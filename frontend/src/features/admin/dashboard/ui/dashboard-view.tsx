'use client';
import { useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Eye, Inbox, List, School, Search, User, Users, type LucideIcon } from 'lucide-react';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { formatNumber, percentChange } from '@/shared/lib/format';
import { Skeleton } from '@/shared/ui/states';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { PageTabs } from '@/features/admin/shared/ui/work-list';
import { DASHBOARD_RANGES, KPI_KEYS, type DashboardCounts, type DashboardRange } from '../domain/dashboard';
import { dashboardRepository } from '../infrastructure/dashboard.repository';
import { SalesDashboard } from './sales-dashboard';

const TrendChart = dynamic(() => import('./trend-chart').then((m) => m.TrendChart), { ssr: false, loading: () => <Skeleton style={{ height: 260 }} /> });
const ICONS: Record<keyof DashboardCounts, LucideIcon> = { sessions: Eye, visitors: Users, pageViews: List, schoolSearches: Search, schoolViews: School, newLeads: Inbox, newStudents: User };

/** /admin — super admins get two tabs: "Tư vấn & hồ sơ" (default) and "Website"; other admins see the website stats. */
export function DashboardView() {
  const t = useTranslations('admin.sales');
  const { session } = useAdminSession();
  const [tab, setTab] = useState<'sales' | 'website'>('sales');
  if (!session?.isSuperAdmin) return <WebsiteDashboard />;
  const tabs = <PageTabs label={t('tabSales')} value={tab} onChange={setTab} items={[{ key: 'sales', label: t('tabSales') }, { key: 'website', label: t('tabWebsite') }]} />;
  return tab === 'sales' ? <SalesDashboard tabs={tabs} /> : <WebsiteDashboard tabs={tabs} />;
}

/** Website stats: KPIs for Today / 7 days / 30 days vs the previous period, 30-day trend, top 5 searched schools. */
function WebsiteDashboard({ tabs }: { tabs?: ReactNode }) {
  const t = useTranslations('admin.dashboard');
  const { can } = useAdminSession();
  const [range, setRange] = useState<DashboardRange>('today');
  const summary = useQuery({ queryKey: ['admin', 'dashboard', 'summary', range], queryFn: () => dashboardRepository.summary(range), placeholderData: (p) => p });
  const trend = useQuery({ queryKey: ['admin', 'dashboard', 'trend'], queryFn: dashboardRepository.trend });
  const top = useQuery({ queryKey: ['admin', 'dashboard', 'top'], queryFn: dashboardRepository.topSchools });
  const maxClicks = Math.max(1, ...(top.data ?? []).map((s) => s.clicks));

  return (
    <>
      <PageHeader title={t('title')} crumb={t('crumb')} actions={
        <div className="seg" role="tablist" style={{ margin: 0 }}>
          {DASHBOARD_RANGES.map((r) => <a key={r} role="tab" tabIndex={0} aria-selected={range === r} className={range === r ? 'on' : undefined} onClick={() => setRange(r)} onKeyDown={(e) => e.key === 'Enter' && setRange(r)}>{t(`range.${r}`)}</a>)}
        </div>
      } />
      {tabs}
      <p className="small muted" style={{ margin: tabs ? '0 0 14px' : '-8px 0 14px' }}>{t('note')}</p>
      <div className="grid g4">
        {KPI_KEYS.map((k) => {
          const Icon = ICONS[k];
          const cur = summary.data?.current[k];
          const delta = summary.data ? percentChange(summary.data.current[k], summary.data.previous[k]) : null;
          return (
            <div key={k} className="card kpi">
              <small><Icon className="i" aria-hidden />{t(`kpi.${k}`)}</small>
              {cur === undefined ? <Skeleton style={{ height: 34, width: 90, marginTop: 6 }} /> : <b>{formatNumber(cur, 'vi-VN')}</b>}
              {summary.data && <div className={`d ${delta === null ? '' : delta < 0 ? 'down' : 'up'}`}>{delta === null ? t('noPrev') : t('vsPrev', { delta: `${delta > 0 ? '+' : ''}${delta}%` })}</div>}
            </div>
          );
        })}
      </div>
      <div className="grid mt16" style={{ gridTemplateColumns: 'minmax(0,1.7fr) minmax(0,1fr)' }}>
        <div className="card" style={{ padding: 18 }}>
          <div className="row between wrapf">
            <b style={{ color: 'var(--heading)' }}>{t('trendTitle')}</b>
            <span className="row small">
              <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 3, background: 'var(--char)', display: 'inline-block' }} />{t('seriesSessions')}</span>
              <span className="row" style={{ gap: 5 }}><i style={{ width: 12, height: 3, background: 'var(--brand)', display: 'inline-block' }} />{t('seriesSearches')}</span>
            </span>
          </div>
          <div className="mt16">{trend.data ? <TrendChart data={trend.data} labels={{ sessions: t('seriesSessions'), searches: t('seriesSearches') }} /> : <Skeleton style={{ height: 260 }} />}</div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <b style={{ color: 'var(--heading)' }}>{t('topTitle')}</b>
          <p className="xs muted">{t('topDesc')}</p>
          {top.data && top.data.length === 0 ? <p className="small muted mt16">{t('topEmpty')}</p> : (
            <table className="t mt8">
              <thead><tr><th>#</th><th>{t('topSchool')}</th><th style={{ textAlign: 'right' }}>{t('topClicks')}</th></tr></thead>
              <tbody>
                {(top.data ?? []).map((s, i) => (
                  <tr key={s.schoolId}>
                    <td>{i + 1}</td>
                    <td>{can('school:read') ? <Link className="bold" style={{ color: 'var(--brand-ink)' }} href={ADMIN_ROUTES.school(s.schoolId)}>{s.name}</Link> : <b>{s.name}</b>}</td>
                    <td style={{ textAlign: 'right' }}><b>{formatNumber(s.clicks, 'vi-VN')}</b><div className="bar-track"><div className="bar-fill" style={{ width: `${(s.clicks / maxClicks) * 100}%` }} /></div></td>
                  </tr>
                ))}
                {!top.data && Array.from({ length: 5 }, (_, i) => <tr key={i}><td colSpan={3}><Skeleton style={{ height: 16 }} /></td></tr>)}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
