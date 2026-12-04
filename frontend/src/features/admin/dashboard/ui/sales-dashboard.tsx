'use client';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftRight } from 'lucide-react';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { DOSSIER_PHASES, type DossierPhase, type LeadStatus } from '@/shared/constants/enums';
import { DOSSIER_STALE_DAYS } from '@/shared/constants/limits';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { daysSince } from '@/shared/lib/vn-date';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Skeleton } from '@/shared/ui/states';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { DossierFlags, DossierStatusBadge } from '@/features/admin/dossiers/ui/dossier-bits';
import { dossiersKey, useDossierStatuses } from '@/features/admin/dossiers/infrastructure/dossier.repository';
import { leadsKey } from '@/features/admin/leads/infrastructure/lead.repository';

const RANGES = ['30d', 'month', 'quarter'] as const;
type Range = (typeof RANGES)[number];

interface SalesData {
  range: Range;
  kpis: {
    unassignedLeads: number; lateLeads: number; leadsInRange: number; convertedInRange: number; conversionRate: number | null;
    openDossiers: number; needMore: number; onHold: number; staleDossiers: number;
    success: number; fail: number; withdrawn: number; successRate: number | null;
  };
  funnel: { status: LeadStatus; count: number }[];
  phases: Record<DossierPhase, number>;
  consultants: { id: string; fullName: string; openLeads: number; openDossiers: number; overdue: number; avgFirstResponseHours: number | null; accepted: number; withResult: number }[];
  staleList: { id: string; code: string; fullName: string; statusId: string; needMore: boolean; onHold: boolean; statusChangedAt: string; assignee: { id: string; fullName: string } | null }[];
}

const salesKey = ['admin', 'sales', 'dashboard'] as const;
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
const hours = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: 1 });

/** "Tư vấn & hồ sơ" (super admin): lead / dossier KPIs, funnel, open dossiers by phase, consultants with hand-over, stale list. */
export function SalesDashboard({ tabs }: { tabs: ReactNode }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [range, setRange] = useState<Range>('30d');
  const [handover, setHandover] = useState<{ id: string; fullName: string } | null>(null);
  const q = useQuery({
    queryKey: [...salesKey, range], placeholderData: (p) => p,
    queryFn: async () => (await browserApi<SalesData>(API_ROUTES.admin.salesDashboard, { query: { range } })).data,
  });
  const statuses = useDossierStatuses();
  const d = q.data;
  const k = d?.kpis;
  const fmax = Math.max(1, ...(d?.funnel ?? []).map((f) => f.count));
  const pmax = Math.max(1, ...DOSSIER_PHASES.map((p) => d?.phases[p] ?? 0));

  const kpis: { label: string; value: ReactNode; desc: string; alert?: boolean }[] = k ? [
    { label: t('sales.kUnassigned'), value: k.unassignedLeads, desc: t('sales.kUnassignedD'), alert: k.unassignedLeads > 0 },
    { label: t('sales.kLate'), value: k.lateLeads, desc: t('sales.kLateD'), alert: k.lateLeads > 0 },
    { label: t('sales.kConv'), value: pct(k.conversionRate), desc: t('sales.kConvD', { a: k.convertedInRange, b: k.leadsInRange }) },
    { label: t('sales.kOpen'), value: k.openDossiers, desc: t('sales.kOpenD', { need: k.needMore, hold: k.onHold }) },
    { label: t('sales.kStale'), value: k.staleDossiers, desc: t('sales.kStaleD'), alert: k.staleDossiers > 0 },
    { label: t('sales.kSuccess'), value: pct(k.successRate), desc: t('sales.kSuccessD', { ok: k.success, fail: k.fail, wd: k.withdrawn }) },
  ] : [];

  return (
    <>
      <PageHeader title={t('dashboard.title')} crumb={t('sales.crumb')} actions={
        <select className="inp" style={{ width: 'auto' }} aria-label={t('sales.crumb')} value={range} onChange={(e) => setRange(e.target.value as Range)}>
          {RANGES.map((r) => <option key={r} value={r}>{t(`sales.range.${r}`)}</option>)}
        </select>
      } />
      {tabs}
      {!d ? <><Skeleton style={{ height: 110 }} /><Skeleton style={{ height: 260, marginTop: 16 }} /></> : (
        <>
          <div className="kpis">
            {kpis.map((x) => <div key={x.label} className={x.alert ? 'card alert' : 'card'}><small>{x.label}</small><b>{x.value}</b><span className="d">{x.desc}</span></div>)}
          </div>
          <div className="g2x mt16">
            <div className="card" style={{ padding: 18 }}>
              <b>{t('sales.funnel')}</b>
              <div className="hbars mt16">
                {d.funnel.map((f, i) => (
                  <FunnelRow key={f.status} label={f.status === 'CONVERTED' ? t('sales.funnelConverted') : t(`leadStatus.${f.status}`)} value={f.count} max={fmax} soft={i < d.funnel.length - 1} />
                ))}
              </div>
            </div>
            <div className="card" style={{ padding: 18 }}>
              <b>{t('sales.phases')}</b>
              <div className="hbars mt16">
                {DOSSIER_PHASES.map((p) => <FunnelRow key={p} label={`${p} · ${t(`phase.${p}`)}`} value={d.phases[p] ?? 0} max={pmax} />)}
              </div>
            </div>
          </div>

          <div className="card mt16">
            <div className="row between wrapf" style={{ padding: '14px 18px' }}><b>{t('sales.consultants')}</b><span className="small muted">{t('sales.consultantsHint')}</span></div>
            <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
              <table className="t">
                <thead><tr><th>{t('sales.cName')}</th><th>{t('sales.cLeads')}</th><th>{t('sales.cDossiers')}</th><th>{t('sales.cOverdue')}</th><th>{t('sales.cResp')}</th><th>{t('sales.cAccepted')}</th><th /></tr></thead>
                <tbody>
                  {d.consultants.map((c) => (
                    <tr key={c.id}>
                      <td><b>{c.fullName}</b></td>
                      <td className="mono">{c.openLeads}</td>
                      <td className="mono">{c.openDossiers}</td>
                      <td className="mono" style={c.overdue ? { color: 'var(--danger)', fontWeight: 700 } : undefined}>{c.overdue}</td>
                      <td className="small">{c.avgFirstResponseHours === null ? t('sales.none') : t('sales.hours', { n: hours(c.avgFirstResponseHours) })}</td>
                      <td className="small">{c.withResult ? `${c.accepted}/${c.withResult}` : t('sales.none')}</td>
                      <td><Button variant="outline" size="xs" disabled={!c.openLeads && !c.openDossiers} onClick={() => setHandover(c)}><ArrowLeftRight className="i" aria-hidden /> {t('sales.handover')}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card mt16">
            <div style={{ padding: '14px 18px' }}><b>{t('sales.staleTitle')}</b></div>
            <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
              <table className="t">
                <thead><tr><th>{t('sales.sCode')}</th><th>{t('sales.sStudent')}</th><th>{t('sales.sStatus')}</th><th>{t('sales.sAssignee')}</th><th>{t('sales.sDays')}</th></tr></thead>
                <tbody>
                  {d.staleList.length ? d.staleList.map((s) => {
                    const days = daysSince(s.statusChangedAt);
                    return (
                      <tr key={s.id} className="clickable" tabIndex={0} onClick={() => router.push(ADMIN_ROUTES.dossier(s.id))} onKeyDown={(e) => e.key === 'Enter' && router.push(ADMIN_ROUTES.dossier(s.id))}>
                        <td><b>{s.code}</b></td>
                        <td>{s.fullName}</td>
                        <td><DossierStatusBadge statuses={statuses.data} statusId={s.statusId} withdrawn={false} /> <DossierFlags d={s} small /></td>
                        <td className="small">{s.assignee?.fullName ?? t('leads.unassigned')}</td>
                        <td className="small" style={days > DOSSIER_STALE_DAYS ? { color: 'var(--danger)', fontWeight: 700 } : undefined}>{t('dossiers.daysAgo', { n: days })}</td>
                      </tr>
                    );
                  }) : <tr><td colSpan={5} className="muted small">{t('sales.none')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      {handover && <HandoverDialog from={handover} onClose={() => setHandover(null)} />}
    </>
  );
}

function FunnelRow({ label, value, max, soft }: { label: string; value: number; max: number; soft?: boolean }) {
  return <><span>{label}</span><div className={soft ? 'bar q' : 'bar'} style={{ width: `${(value / max) * 100}%` }} /><span className="v">{value}</span></>;
}

/** Moves every open lead and dossier of one consultant to another (one history row each). */
function HandoverDialog({ from, onClose }: { from: { id: string; fullName: string }; onClose: () => void }) {
  const t = useTranslations('admin');
  const options = useSalesOptions();
  const work = useQuery({
    queryKey: ['admin', 'sales', 'workload', from.id],
    queryFn: async () => (await browserApi<{ leads: number; dossiers: number }>(API_ROUTES.admin.salesWorkload(from.id))).data,
  });
  const staff = (options.data?.staff ?? []).filter((s) => s.id !== from.id);
  const [to, setTo] = useState('');
  const pick = to || staff[0]?.id || '';
  const m = useAdminMutation(
    async () => (await browserApi<{ leads: number; dossiers: number }>(API_ROUTES.admin.salesHandover, { method: 'POST', body: { fromId: from.id, toId: pick } })).data,
    { invalidate: [salesKey, leadsKey, dossiersKey], success: (r) => t('sales.handoverDone', { leads: r.leads, dossiers: r.dossiers }), onSuccess: onClose },
  );
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('sales.handoverTitle', { name: from.fullName })} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={m.isPending} disabled={!pick || !work.data} onClick={() => m.mutate(undefined)}>{t('sales.handover')}</Button></>}>
      {work.data ? <p className="small">{t.rich('sales.handoverIntro', { leads: work.data.leads, dossiers: work.data.dossiers, b: (c) => <b>{c}</b> })}</p> : <Skeleton style={{ height: 18 }} />}
      <div className="field mt8"><label htmlFor="ho-to">{t('sales.handoverTo')}</label>
        <select className="inp" id="ho-to" value={pick} onChange={(e) => setTo(e.target.value)}>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</select></div>
      <p className="xs muted">{t('sales.handoverHint')}</p>
    </Dialog>
  );
}
