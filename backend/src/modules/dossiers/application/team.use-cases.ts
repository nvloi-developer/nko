import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { assertSuperAdmin } from '../../../shared/domain/assignment-scope';
import { AuditAction } from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { TEAM_STORE, TeamStore } from './config.ports';

/** Dropdown data for the lead/dossier screens + bulk handover when a consultant leaves. */
@Injectable()
export class TeamUseCase {
  constructor(
    @Inject(TEAM_STORE) private readonly store: TeamStore,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Staff list only for super_admin (the one who assigns); schools for the dossier forms. */
  async options(actor: Actor) {
    const [staff, schools] = await Promise.all([actor.isSuperAdmin ? this.store.staff() : Promise.resolve([]), this.store.schools()]);
    return { staff, schools };
  }

  async workload(fromId: string, actor: Actor) {
    assertSuperAdmin(actor);
    const w = await this.store.openWork(fromId);
    return { leads: w.leadIds.length, dossiers: w.dossierIds.length };
  }

  /** Moves every open lead and open dossier; each gets a "Bàn giao" history row. */
  @Transactional()
  async handover(fromId: string, toId: string, actor: Actor): Promise<{ leads: number; dossiers: number }> {
    assertSuperAdmin(actor);
    if (fromId === toId) throw new ValidationError('Pick another person', { field: 'toId' });
    if (!(await this.store.isActiveStaff(toId))) throw new ValidationError('Assignee must be an active admin', { field: 'toId' });
    const work = await this.store.openWork(fromId);
    await this.store.moveWork(work, fromId, toId, actor.id, this.clock.now());
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'handover', resourceId: fromId,
      summary: `Bàn giao ${work.leadIds.length} lead và ${work.dossierIds.length} hồ sơ`, after: { from: fromId, to: toId },
    });
    return { leads: work.leadIds.length, dossiers: work.dossierIds.length };
  }
}
