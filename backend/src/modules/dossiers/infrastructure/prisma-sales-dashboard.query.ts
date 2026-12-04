import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Prisma } from '@prisma/client';
import { DossierPhase, LeadStatus } from '../../../shared/domain/constants/enums';
import { DOSSIER_STALE_DAYS, LEAD_NEW_FLAG_HOURS } from '../../../shared/domain/constants/limits';
import { vnToday } from '../../../shared/domain/vn-date';
import { PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { OPEN_LEAD_STATUSES } from '../../leads/domain/lead';
import { SalesDashboard, SalesDashboardQuery } from '../application/config.ports';

/** Funnel stages in order; a lead counts for every stage up to the furthest one it reached. */
const FUNNEL: readonly LeadStatus[] = ['NEW', 'CONTACTING', 'CONSULTED', 'CONSIDERING', 'CONVERTED'];

@Injectable()
export class PrismaSalesDashboardQuery implements SalesDashboardQuery {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  private get tx() {
    return this.txHost.tx;
  }

  async get(from: Date, now: Date): Promise<SalesDashboard> {
    const today = vnToday(now);
    const staleBefore = new Date(now.getTime() - DOSSIER_STALE_DAYS * 86400_000);
    const lateBefore = new Date(now.getTime() - LEAD_NEW_FLAG_HOURS * 3600_000);
    const open = { in: [...OPEN_LEAD_STATUSES] };
    const lateWhere: Prisma.LeadWhereInput = { OR: [{ status: 'NEW', createdAt: { lt: lateBefore } }, { status: open, nextContactAt: { lt: today } }] };

    const statuses = await this.tx.dossierStatus.findMany({ select: { id: true, name: true, phase: true, kind: true, branchGroup: true, isSetback: true } });
    const phaseOf = new Map(statuses.map((s) => [s.id, s.phase]));

    const [unassignedLeads, lateLeads, leadsInRange, convertedInRange, openDossiers, needMore, onHold, stale, success, fail, withdrawn] = await Promise.all([
      this.tx.lead.count({ where: { assigneeId: null, status: open } }),
      this.tx.lead.count({ where: lateWhere }),
      this.tx.lead.count({ where: { createdAt: { gte: from } } }),
      this.tx.lead.count({ where: { createdAt: { gte: from }, status: 'CONVERTED' } }),
      this.tx.dossier.count({ where: { closedAt: null } }),
      this.tx.dossier.count({ where: { closedAt: null, needMore: true } }),
      this.tx.dossier.count({ where: { closedAt: null, onHold: true } }),
      this.tx.dossier.count({ where: { closedAt: null, statusChangedAt: { lt: staleBefore } } }),
      this.tx.dossier.count({ where: { closedAt: { gte: from }, withdrawnAt: null, status: { kind: 'SUCCESS_END' } } }),
      this.tx.dossier.count({ where: { closedAt: { gte: from }, withdrawnAt: null, status: { kind: 'FAIL_END' } } }),
      this.tx.dossier.count({ where: { withdrawnAt: { gte: from } } }),
    ]);

    // Funnel: furthest stage reached by leads created in the range (current status or any past status change).
    const reached = await this.tx.$queryRaw<{ stage: number; n: bigint }[]>`
      WITH s AS (
        SELECT l.id, GREATEST(
          array_position(${FUNNEL as string[]}::text[], l.status::text),
          COALESCE((SELECT MAX(array_position(${FUNNEL as string[]}::text[], a.to_status::text)) FROM lead_activities a WHERE a.lead_id = l.id), 0)
        ) AS stage
        FROM leads l WHERE l.created_at >= ${from}
      )
      SELECT COALESCE(stage, 1)::int AS stage, COUNT(*)::bigint AS n FROM s GROUP BY 1`;
    const funnel = FUNNEL.map((st, i) => ({ status: st, count: reached.filter((r) => r.stage >= i + 1).reduce((a, r) => a + Number(r.n), 0) }));

    const byStatus = await this.tx.dossier.groupBy({ by: ['statusId'], where: { closedAt: null }, _count: { _all: true } });
    const phases: Record<DossierPhase, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, G: 0 };
    for (const g of byStatus) {
      const p = phaseOf.get(g.statusId);
      if (p) phases[p] += g._count._all;
    }

    const staff = await this.tx.profile.findMany({
      where: { role: { in: ['admin', 'super_admin'] }, isLocked: false },
      select: { id: true, fullName: true, role: true },
      orderBy: { fullName: 'asc' },
    });
    const resultIds = statuses.filter((s) => s.phase === 'E' && s.branchGroup).map((s) => s.id);
    const acceptedIds = statuses.filter((s) => s.phase === 'E' && s.branchGroup && !s.isSetback).map((s) => s.id);
    const consultants = [];
    for (const p of staff) {
      const [leads, dossiers, lateL, staleD, response, results] = await Promise.all([
        this.tx.lead.count({ where: { assigneeId: p.id, status: open } }),
        this.tx.dossier.count({ where: { assigneeId: p.id, closedAt: null } }),
        this.tx.lead.count({ where: { AND: [{ assigneeId: p.id }, lateWhere] } }),
        this.tx.dossier.count({ where: { assigneeId: p.id, closedAt: null, statusChangedAt: { lt: staleBefore } } }),
        // first human contact after the lead came in (system rows CREATED/ASSIGN do not count)
        this.tx.$queryRaw<{ hours: number | null }[]>`
          SELECT AVG(EXTRACT(EPOCH FROM (f.first_at - l.created_at)) / 3600)::float AS hours
          FROM leads l
          JOIN LATERAL (SELECT MIN(a.created_at) AS first_at FROM lead_activities a
                        WHERE a.lead_id = l.id AND a.type NOT IN ('CREATED', 'ASSIGN')) f ON f.first_at IS NOT NULL
          WHERE l.assignee_id = ${p.id}::uuid AND l.created_at >= ${from}`,
        this.tx.$queryRaw<{ accepted: bigint; total: bigint }[]>`
          SELECT COUNT(DISTINCT d.id) FILTER (WHERE e.to_status_id = ANY(${acceptedIds}::uuid[]))::bigint AS accepted,
                 COUNT(DISTINCT d.id)::bigint AS total
          FROM dossiers d JOIN dossier_events e ON e.dossier_id = d.id AND e.type = 'STATUS_CHANGE' AND e.undone_at IS NULL
          WHERE d.assignee_id = ${p.id}::uuid AND e.to_status_id = ANY(${resultIds}::uuid[])`,
      ]);
      if (p.role === 'super_admin' && !leads && !dossiers) continue;
      consultants.push({
        id: p.id, fullName: p.fullName, openLeads: leads, openDossiers: dossiers, overdue: lateL + staleD,
        avgFirstResponseHours: response[0]?.hours ?? null,
        accepted: Number(results[0]?.accepted ?? 0), withResult: Number(results[0]?.total ?? 0),
      });
    }

    const staleList = await this.tx.dossier.findMany({
      where: { closedAt: null },
      orderBy: { statusChangedAt: 'asc' },
      take: 5,
      select: { id: true, code: true, fullName: true, statusId: true, needMore: true, onHold: true, statusChangedAt: true, assignee: { select: { id: true, fullName: true } } },
    });

    return {
      from,
      kpis: {
        unassignedLeads, lateLeads, leadsInRange, convertedInRange,
        conversionRate: leadsInRange ? convertedInRange / leadsInRange : null,
        openDossiers, needMore, onHold, staleDossiers: stale,
        success, fail, withdrawn, successRate: success + fail ? success / (success + fail) : null,
      },
      funnel, phases, consultants, staleList,
    };
  }
}
