'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowLeftRight, Check, ChevronDown, Flag, Link2, Mail, Phone, School, User, X } from 'lucide-react';
import { formatDate } from '@/shared/lib/format';
import { daysSince } from '@/shared/lib/vn-date';
import { DOSSIER_STALE_DAYS } from '@/shared/constants/limits';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/states';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { ActionBanner } from '@/features/admin/shared/ui/work-list';
import {
  eventGroup, formatIntake, isClosed, nextStatus, openDocuments, trackStatuses, type DossierDetail, type DossierStatus,
} from '../domain/dossier-admin';
import { dossierRepository, dossiersKey, useDossierStatuses } from '../infrastructure/dossier.repository';
import { DossierFlags, DossierStatusBadge } from './dossier-bits';
import { ReassignDialog, WithdrawDialog } from './dossier-dialogs';
import { DocumentsPanel } from './documents-panel';
import { HistoryPanel, NotesPanel } from './history-panel';
import { InfoPanel } from './info-panel';
import { ProgressPanel } from './progress-panel';

type Tab = 'progress' | 'docs' | 'history' | 'notes' | 'info';
const TABS: Tab[] = ['progress', 'docs', 'history', 'notes', 'info'];

export const dossierKey = (id: string) => [...dossiersKey, 'detail', id] as const;

/** /admin/dossiers/[id] — header with flags & actions, left rail (tab kept in the URL), undo bar for the last move. */
export function DossierDetailView({ id }: { id: string }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tab = (TABS.includes(sp.get('tab') as Tab) ? sp.get('tab') : 'progress') as Tab;
  const setTab = (k: Tab, extra?: Record<string, string>) => {
    const next = new URLSearchParams(extra);
    if (k !== 'progress') next.set('tab', k);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const { session, can } = useAdminSession();
  const q = useQuery({ queryKey: dossierKey(id), queryFn: () => dossierRepository.get(id) });
  const statuses = useDossierStatuses();
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<'withdraw' | 'reassign' | null>(null);
  const [pickTo, setPickTo] = useState<string | null>(null);
  const d = q.data;
  const canUpdate = can('dossier:update');

  const flag = useAdminMutation((v: { flag: 'NEED_MORE' | 'ON_HOLD'; on: boolean }) => dossierRepository.setFlag(id, v.flag, v.on), {
    invalidate: [dossiersKey],
    success: (_r, v) => {
      const name = t(v.flag === 'NEED_MORE' ? 'dossiers.flagNeed' : 'dossiers.flagHold');
      return v.on ? t('dossiers.flagOnDone', { flag: name }) + (v.flag === 'NEED_MORE' && d?.email ? t('dossiers.flagEmail') : '') : t('dossiers.flagOffDone', { flag: name });
    },
  });

  if (!d || !statuses.data) {
    return q.isError ? <div className="card" style={{ padding: 24 }}><p className="muted">{t('common.loadErrorT')}</p><Button size="xs" variant="outline" onClick={() => void q.refetch()}>{t('common.retry')}</Button></div>
      : <><Skeleton style={{ height: 140 }} /><Skeleton style={{ height: 400, marginTop: 18 }} /></>;
  }
  const list = trackStatuses(statuses.data, d.track);
  const current = statuses.data.find((s) => s.id === d.statusId);
  const closed = isClosed(d);
  const idx = list.findIndex((s) => s.id === d.statusId);
  const okDocs = d.documents.filter((x) => x.status === 'APPROVED').length;
  const fix = d.documents.filter((x) => x.status === 'NEEDS_FIX').length;
  const pend = d.documents.filter((x) => x.status === 'SUBMITTED').length;
  const intake = formatIntake(d.intakeYear, d.intakeMonth);
  const rail: { key: Tab; label: string; count?: string | number; tone?: string }[] = [
    { key: 'progress', label: t('dossiers.railProgress'), count: `${idx + 1}/${list.length}` },
    { key: 'docs', label: t('dossiers.railDocs'), count: `${okDocs}/${d.documents.length}`, tone: fix ? 'hot' : pend ? 'warn' : undefined },
    { key: 'history', label: t('dossiers.railHistory'), count: d.events.filter((e) => eventGroup(e) !== 'int').length },
    { key: 'notes', label: t('dossiers.railNotes'), count: d.events.filter((e) => e.type === 'NOTE').length },
    { key: 'info', label: t('dossiers.railInfo') },
  ];

  return (
    <>
      <DetailBanner d={d} list={list} current={current} onGo={(k, to) => { setTab(k); if (to) setPickTo(to); }} />
      <Link className="backlink" href={ADMIN_ROUTES.dossiers}><ArrowLeft className="i" aria-hidden /> {t('dossiers.back')}</Link>
      <div className="dhead card">
        <div className="dtop">
          <div>
            <div className="crumb">{t('dossiers.createdOn', { code: d.code, date: formatDate(d.createdAt) })}</div>
            <h1 className="dname">{d.fullName}</h1>
            <div className="row wrapf" style={{ gap: 6 }}>
              <DossierStatusBadge statuses={statuses.data} statusId={d.statusId} withdrawn={!!d.withdrawnAt} />
              <span className="badge">{te(`track.${d.track}`)} · {te(`studyLevel.${d.studyLevel}`)}</span>
              {d.paid ? <span className="badge b-ok"><Check className="i" style={{ width: 12, height: 12 }} aria-hidden /> {t('dossiers.paid')}</span> : <span className="badge">{t('dossiers.unpaid')}</span>}
              <DossierFlags d={d} />
            </div>
          </div>
          {!closed && canUpdate && (
            <div className="acts">
              <div className="dd-wrap">
                <Button variant="outline" size="xs" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><Flag className="i" aria-hidden /> {t('dossiers.flags')} <ChevronDown className="i" aria-hidden /></Button>
                {menu && (
                  <div className="ddm" role="menu" onMouseLeave={() => setMenu(false)}>
                    <button type="button" role="menuitem" onClick={() => { setMenu(false); flag.mutate({ flag: 'NEED_MORE', on: !d.needMore }); }}>{d.needMore ? t('dossiers.flagNeedOff') : t('dossiers.flagNeedOn')}</button>
                    <button type="button" role="menuitem" onClick={() => { setMenu(false); flag.mutate({ flag: 'ON_HOLD', on: !d.onHold }); }}>{d.onHold ? t('dossiers.flagHoldOff') : t('dossiers.flagHoldOn')}</button>
                    <button type="button" role="menuitem" className="danger" onClick={() => { setMenu(false); setDialog('withdraw'); }}>{t('dossiers.withdrawMenu')}</button>
                  </div>
                )}
              </div>
              {session?.isSuperAdmin && <Button variant="outline" size="xs" onClick={() => setDialog('reassign')}><ArrowLeftRight className="i" aria-hidden /> {t('dossiers.reassign')}</Button>}
              <Button variant="dark" size="xs" onClick={() => setTab('progress')}>{t('dossiers.changeStatus')}</Button>
            </div>
          )}
          {closed && session?.isSuperAdmin && <div className="acts"><Button variant="outline" size="xs" onClick={() => setDialog('reassign')}><ArrowLeftRight className="i" aria-hidden /> {t('dossiers.reassign')}</Button></div>}
        </div>
        <div className="dmeta">
          <span><User className="i" aria-hidden /> {t('dossiers.metaAssignee')} <b>{d.assignee?.fullName ?? t('leads.unassigned')}</b></span>
          <span><School className="i" aria-hidden /> {d.school?.name ?? t('dossiers.noSchool')}{intake && `, ${t('dossiers.intakeSep')} ${intake}`}</span>
          <span><Phone className="i" aria-hidden /> {d.phone}</span>
          {d.email && <span><Mail className="i" aria-hidden /> {d.email}</span>}
          <span><Link2 className="i" aria-hidden /> {d.student ? t('dossiers.metaLinked') : t('dossiers.metaNotLinked')}</span>
        </div>
      </div>
      <div className="dlay">
        <nav className="rail" aria-label={t('dossiers.title')}>
          {rail.map((r) => (
            <a key={r.key} href={`?tab=${r.key}`} className={tab === r.key ? 'on' : undefined} aria-current={tab === r.key ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); setTab(r.key); }}>
              <span>{r.label}</span>{r.count !== undefined && <span className={cn('rc', r.tone)}>{r.count}</span>}
            </a>
          ))}
        </nav>
        <div className="dmain">
          {tab === 'progress' && <ProgressPanel d={d} statuses={statuses.data} pickTo={pickTo} onPicked={() => setPickTo(null)} />}
          {tab === 'docs' && <DocumentsPanel d={d} initialFilter={sp.get('doc') ?? ''} />}
          {tab === 'history' && <HistoryPanel d={d} statuses={statuses.data} />}
          {tab === 'notes' && <NotesPanel d={d} />}
          {tab === 'info' && <InfoPanel d={d} />}
        </div>
      </div>
      <UndoBar d={d} statuses={statuses.data} />
      {dialog === 'withdraw' && <WithdrawDialog d={d} onClose={() => setDialog(null)} />}
      {dialog === 'reassign' && <ReassignDialog d={d} onClose={() => setDialog(null)} />}
    </>
  );
}

/** One action banner, most urgent first: setback → missing documents → stale → next step needs a call. */
function DetailBanner({ d, list, current, onGo }: { d: DossierDetail; list: DossierStatus[]; current: DossierStatus | undefined; onGo: (tab: Tab, pickTo?: string) => void }) {
  const t = useTranslations('admin');
  if (isClosed(d) || !current) return null;
  const act = t('leads.act');
  if (current.isSetback) return <ActionBanner tone="bad" text={t('dossiers.bannerSetback', { status: current.name })} action={act} onClick={() => onGo('progress')} />;
  if (d.needMore) return <ActionBanner tone="bad" text={t('dossiers.bannerNeedDocs', { n: openDocuments(d.documents) })} action={act} onClick={() => onGo('docs')} />;
  const days = daysSince(d.statusChangedAt);
  if (days > DOSSIER_STALE_DAYS) return <ActionBanner tone="bad" text={t('dossiers.bannerStaleOne', { n: days, status: current.name })} action={act} onClick={() => onGo('progress')} />;
  const nx = nextStatus(list, current);
  if (nx?.requiresCall) return <ActionBanner text={t('dossiers.bannerCall', { status: nx.name })} action={act} onClick={() => onGo('progress', nx.id)} />;
  return null;
}

/** "Đã chuyển … sang …. Email gửi sau 4:58 · Hoàn tác" — shown while the API still offers the undo. */
function UndoBar({ d, statuses }: { d: DossierDetail; statuses: DossierStatus[] }) {
  const t = useTranslations('admin.dossiers');
  const [hidden, setHidden] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const until = d.undo ? Date.parse(d.undo.until) : 0;
  useEffect(() => {
    if (!d.undo) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [d.undo]);
  const undo = useAdminMutation(() => dossierRepository.undo(d.id, d.undo!.eventId), { invalidate: [dossiersKey], success: t('undone') });
  const to = useMemo(() => statuses.find((s) => s.id === d.statusId), [statuses, d.statusId]);
  if (!d.undo || hidden === d.undo.eventId || until <= now) return null;
  const left = until - now;
  const email = !!(to?.emailEnabled && d.email);
  return (
    <div className="undo" role="status">
      <Mail className="i" aria-hidden />
      <span>{t.rich('undoBar', { code: d.code, status: to?.name ?? '', b: (c) => <b>{c}</b> })} {email
        ? <>{t('undoEmail')} <span className="cd">{Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}</span></>
        : t('undoNoEmail')}</span>
      <button type="button" disabled={undo.isPending} onClick={() => undo.mutate(undefined)}>{t('undo')}</button>
      <button type="button" style={{ borderColor: 'transparent' }} aria-label="Đóng" onClick={() => setHidden(d.undo!.eventId)}><X className="i" aria-hidden /></button>
    </div>
  );
}
