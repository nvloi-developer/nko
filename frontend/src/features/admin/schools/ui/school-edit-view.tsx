'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import type { ContentStatus, StudyLevel } from '@/shared/constants/enums';
import { ADMIN_ROUTES, ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { nameOf } from '@/features/admin/catalog/domain/catalog';
import { catalogKey, catalogRepository } from '@/features/admin/catalog/infrastructure/catalog.repository';
import type { AdminSchoolRecord } from '../domain/school-admin';
import { ERROR_TAB, missingSchoolLocales, toSchoolForm, toSchoolPayload, validateSchoolForm, withAutoSlug, type SchoolForm, type SchoolFormErrors, type SchoolTab } from '../domain/school-form';
import { schoolKey, schoolRepository, schoolsKey } from '../infrastructure/school.repository';
import { ContentTab } from './edit/content-tab';
import { InfoTab } from './edit/info-tab';
import { MediaTab } from './edit/media-tab';
import { ProgramsTab } from './edit/programs-tab';
import { ScholarshipsTab } from './edit/scholarships-tab';

const TABS: SchoolTab[] = ['info', 'content', 'programs', 'scholarships', 'media'];

/** /admin/schools/new and /admin/schools/[id]: loads the record, then hands it to the editor. */
export function SchoolEditView({ id }: { id?: string }) {
  const t = useTranslations('admin');
  const [tab, setTab] = useState<SchoolTab>('info');
  const q = useQuery({ queryKey: schoolKey(id ?? 'new'), queryFn: () => schoolRepository.get(id!), enabled: !!id });
  if (id && q.isPending) return <><PageHeader title="…" crumb={t('schools.crumb')} /><div className="card" style={{ minHeight: 420 }} aria-busy /></>;
  if (id && (q.isError || !q.data)) {
    return (
      <>
        <PageHeader title={t('common.loadErrorT')} crumb={t('schools.crumb')} />
        <div className="card empty" style={{ padding: 24 }}><Button variant="outline" size="sm" onClick={() => void q.refetch()}>{t('common.retry')}</Button></div>
      </>
    );
  }
  // Remount after each save so the form restarts from the stored record.
  return <SchoolEditor key={q.data?.updatedAt ?? 'new'} record={q.data ?? null} tab={tab} setTab={setTab} />;
}

function SchoolEditor({ record, tab, setTab }: { record: AdminSchoolRecord | null; tab: SchoolTab; setTab: (t: SchoolTab) => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const toast = useToast();
  const router = useRouter();
  const { can } = useAdminSession();
  const readOnly = record ? !can('school:update') : !can('school:create');
  const initial = useMemo(() => toSchoolForm(record), [record]);
  const [f, setF] = useState<SchoolForm>(initial);
  const [errors, setErrors] = useState<SchoolFormErrors>({});
  const initialJson = useRef(JSON.stringify(initial));
  const dirty = !readOnly && JSON.stringify(f) !== initialJson.current;

  const regions = useQuery({ queryKey: catalogKey('region'), queryFn: () => catalogRepository.list('region') });
  const majors = useQuery({ queryKey: catalogKey('major'), queryFn: () => catalogRepository.list('major') });
  const regionOptions = (regions.data ?? []).filter((r) => r.isActive || r.id === f.regionId).map((r) => ({ value: r.id, label: nameOf(r, 'vi') }));
  const majorOptions = (majors.data ?? []).filter((m) => m.isActive || f.programs.some((p) => p.majorId === m.id)).map((m) => ({ value: m.id, label: nameOf(m, 'vi') }));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = (fn: (s: SchoolForm) => SchoolForm) => setF((s) => (record ? fn(s) : withAutoSlug(fn(s))));

  const save = useAdminMutation(
    async (status: ContentStatus) => {
      const body = toSchoolPayload(f, { level: (l: StudyLevel) => te(`studyLevel.${l}`), major: (mid) => majorOptions.find((m) => m.value === mid)?.label ?? '' }, status);
      return { status, id: record ? (await schoolRepository.update(record.id, body)).id : (await schoolRepository.create(body)).id };
    },
    {
      invalidate: [schoolsKey, ...(record ? [schoolKey(record.id)] : [])],
      success: ({ status }) => (!record ? t('schoolForm.created') : status === 'PUBLISHED' ? t('schoolForm.savedPublished') : status === 'DRAFT' ? t('schoolForm.savedDraft') : t('common.saved')),
      onSuccess: ({ id }) => {
        initialJson.current = JSON.stringify(f);
        if (!record) router.replace(ADMIN_ROUTES.school(id));
      },
    },
  );

  const submit = (status: ContentStatus) => {
    const e = validateSchoolForm(f);
    setErrors(e);
    const keys = Object.keys(e) as (keyof SchoolFormErrors)[];
    if (keys.length) {
      toast.show(t('schoolForm.fixErrors', { n: keys.length }), 'error');
      if (!keys.some((k) => ERROR_TAB[k] === tab)) setTab(ERROR_TAB[keys[0]]);
      return;
    }
    save.mutate(status);
  };

  const errorTabs = new Set((Object.keys(errors) as (keyof SchoolFormErrors)[]).map((k) => ERROR_TAB[k]));
  const name = record?.translations.find((x) => x.locale === 'vi')?.name ?? '';
  const title = !record ? t('schoolForm.titleNew') : readOnly ? t('schoolForm.titleView', { name }) : t('schoolForm.titleEdit', { name });
  const crumb = <>{t('nav.groupContent')} / <Link href={ADMIN_ROUTES.schools}>{t('schools.title')}</Link> / {record?.slug ?? t('schoolForm.crumbNew')}</>;
  const viewOnSite = record?.status === 'PUBLISHED' && (
    <Button variant="outline" size="sm" asChild><a href={ROUTES.school(record.slug)} target="_blank" rel="noopener noreferrer"><ExternalLink className="i" aria-hidden /> {t('schoolForm.viewOnSite')}</a></Button>
  );
  const actions = readOnly ? <><span className="badge b-warn">{t('common.readOnly')}</span>{viewOnSite}</> : (
    <>
      {dirty && <span className="xs muted">{t('common.unsaved')}</span>}
      {viewOnSite}
      <Button variant="outline" size="sm" asChild><Link href={ADMIN_ROUTES.schools}>{t('common.cancel')}</Link></Button>
      {f.status === 'ARCHIVED' && record ? (
        <Button size="sm" loading={save.isPending} onClick={() => submit('ARCHIVED')}>{t('schoolForm.saveOnly')}</Button>
      ) : (
        <>
          <Button variant="outline" size="sm" disabled={save.isPending} onClick={() => submit('DRAFT')}>{t('schoolForm.saveDraft')}</Button>
          <Button size="sm" loading={save.isPending} onClick={() => submit('PUBLISHED')}>{t('schoolForm.savePublish')}</Button>
        </>
      )}
    </>
  );

  const tabProps = { f, update, readOnly, errors };
  const missing = missingSchoolLocales(f).length > 0;

  return (
    <>
      <PageHeader title={title} crumb={crumb} actions={actions} />
      <div className="tabs" role="tablist">
        {TABS.map((k) => (
          <a key={k} role="tab" tabIndex={0} aria-selected={tab === k} className={tab === k ? 'on' : undefined} onClick={() => setTab(k)} onKeyDown={(e) => e.key === 'Enter' && setTab(k)}>
            {t(`schoolForm.tabs.${k}`)}
            {k === 'programs' && f.programs.length > 0 && <span className="xs muted"> ({f.programs.length})</span>}
            {errorTabs.has(k) ? <span className="tdot err" role="img" aria-label={t('common.invalid')} />
              : k === 'content' && missing && <span className="tdot" role="img" title={t('common.langMissing')} aria-label={t('common.langMissing')} />}
          </a>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'info' && <InfoTab {...tabProps} regions={regionOptions} />}
        {tab === 'content' && <ContentTab {...tabProps} />}
        {tab === 'programs' && <ProgramsTab {...tabProps} majors={majorOptions} />}
        {tab === 'scholarships' && <ScholarshipsTab {...tabProps} />}
        {tab === 'media' && <MediaTab {...tabProps} />}
      </div>
    </>
  );
}
