'use client';
import { Fragment } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Phone, Plus, X } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { MAX_COMPARE_SCHOOLS } from '@/shared/constants/limits';
import { LOCALE_INTL, type Locale } from '@/shared/config/i18n';
import { formatKrw, formatNumber, schoolInitials } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { FavoriteButton } from '@/features/favorites/ui/favorite-button';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';
import { TuitionAmount } from '@/features/schools/ui/tuition-amount';
import type { SchoolCompareColumn } from '@/features/schools/domain/school.types';
import { allSame, bestIndexes, COMPARE_GROUPS, COMPARE_ROWS, type CompareRowDef } from '../domain/compare-rows';
import { trayHintKey } from '../domain/compare-list';

const LEVELS = ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR'] as const;

/** Grid compare (mockup "So sánh"): grouped rows, diff tint, best badges, sticky school header, no horizontal scroll on mobile. */
export function CompareTable({ columns, onlyDiff, onRemove, onAdd }: { columns: SchoolCompareColumn[]; onlyDiff: boolean; onRemove: (id: string) => void; onAdd: () => void }) {
  const t = useTranslations();
  const intl = LOCALE_INTL[useLocale() as Locale];
  const lead = useLeadDialog();
  const n = columns.length;
  const addCol = n < MAX_COMPARE_SCHOOLS;
  const perYear = t('schoolCard.perYear');
  const levelLabel = (l: (typeof LEVELS)[number]) => (l === 'LANGUAGE' ? t('enums.studyLevelFilter.LANGUAGE') : t(`enums.studyLevel.${l}`));

  const display = (row: CompareRowDef, c: SchoolCompareColumn): React.ReactNode => {
    switch (row.key) {
      case 'region': return [c.school.region.name, c.school.city].filter(Boolean).join(' · ');
      case 'tier': return c.school.topTier ? t(`enums.topTier.${c.school.topTier}`) : t('compare.unranked');
      case 'own': return c.school.ownership ? t(`enums.ownership.${c.school.ownership}`) : t('compare.none');
      case 'founded': return c.foundedYear ?? t('compare.none');
      case 'students': return `${c.totalStudents != null ? formatNumber(c.totalStudents, intl) : '—'} / ${c.internationalStudents != null ? formatNumber(c.internationalStudents, intl) : '—'}`;
      case 'levels': return LEVELS.filter((l) => c.levels.includes(l)).map(levelLabel).join(', ') || t('compare.none');
      case 'feeLang': case 'feeBach': { const v = row.num?.(c) ?? null; return v == null ? t('compare.none') : <TuitionAmount krw={v} suffix={perYear} />; }
      case 'topik': { const v = row.num?.(c) ?? null; return v == null ? t('compare.none') : v ? `TOPIK ${v}` : t('schoolCard.topikNone'); }
      case 'intakes': return c.intakes.map((i) => t(`enums.intake.${i}`)).join(', ') || t('compare.none');
      case 'schol': return c.scholarshipCount;
      case 'dorm': return c.hasDormitory ? `${t('schoolDetail.dormYes')}${c.dormitoryFeeMin != null ? ` · ${formatKrw(c.dormitoryFeeMin, intl)}${c.dormitoryFeeMax != null && c.dormitoryFeeMax !== c.dormitoryFeeMin ? ` – ${formatKrw(c.dormitoryFeeMax, intl)}` : ''}` : ''}` : t('schoolDetail.dormNo');
      case 'strengths': return c.school.highlights.join(' · ') || t('compare.none');
    }
  };

  const groups = COMPARE_GROUPS.map((g) => {
    const rows = COMPARE_ROWS.filter((r) => r.group === g).flatMap((row) => {
      const raws = columns.map(row.raw);
      const same = allSame(raws);
      if (onlyDiff && same) return [];
      const best = row.best && row.num ? bestIndexes(columns.map(row.num), row.best) : [];
      return [(
        <div className="cg-row" key={row.key} role="row">
          <div className="cg-label" role="rowheader">{t(`compare.r.${row.key}`)}</div>
          {columns.map((c, i) => (
            <div key={c.school.id} className={`cg-cell ${same ? '' : 'diff'}`} role="cell">
              {display(row, c)}
              {best.includes(i) && <span className="best"><Check className="i" aria-hidden />{row.best === 'min' ? t('compare.bestLow') : t('compare.bestMost')}</span>}
            </div>
          ))}
          {addCol && <div className="cg-cell cg-add-cell" aria-hidden />}
        </div>
      )];
    });
    return rows.length ? <Fragment key={g}><div className="cg-group" role="row">{t(`compare.g.${g}`)}</div>{rows}</Fragment> : null;
  });

  return (
    <div className="card cgrid" role="table" aria-label={t('compare.title')} style={{ ['--n' as string]: n, ['--cols' as string]: n + (addCol ? 1 : 0) }}>
      <div className="cg-row cg-headrow" role="row">
        <div className="cg-label hide-m"><span className="xs muted">{t('schoolPicker.count', { n })}</span></div>
        {columns.map((c) => (
          <div key={c.school.id} className="cg-head" role="columnheader">
            <button type="button" className="cg-x" title={t('compare.remove')} aria-label={`${t('compare.remove')} ${c.school.name}`} onClick={() => onRemove(c.school.id)}><X className="i" aria-hidden /></button>
            <div className="lg">{schoolInitials(c.school.name)}</div>
            <b>{c.school.name}</b>
            <span className="xs muted hide-m" lang="ko">{c.school.koreanName}</span>
            <Link className="xs bold hide-m" style={{ color: 'var(--brand-ink)' }} href={ROUTES.school(c.school.slug)}>{t('schoolCard.detail')} →</Link>
          </div>
        ))}
        {addCol && (
          <button type="button" className="cg-head cg-add" onClick={onAdd}>
            <Plus className="i" aria-hidden /><span className="small bold">{t('compare.addSlot')}</span><span className="xs muted">{t(`compareTray.${trayHintKey(n)}`)}</span>
          </button>
        )}
      </div>
      {groups}
      <div className="cg-row cg-foot" role="row">
        <div className="cg-label hide-m" />
        {columns.map((c) => (
          <div key={c.school.id} className="cg-cell">
            <Button size="xs" block onClick={() => lead.open({ source: 'SCHOOL_COMPARE', schools: [{ id: c.school.id, name: c.school.name }] })}>{t('compare.consult')}</Button>
            <FavoriteButton schoolId={c.school.id} variant="outline" withLabel />
          </div>
        ))}
        {addCol && <div className="cg-cell cg-add-cell" aria-hidden />}
      </div>
      <div className="cg-all">
        <div><b>{t('compare.consultAll', { n })}</b><div className="small muted">{t('compare.consultAllD', { n })}</div></div>
        <Button onClick={() => lead.open({ source: 'SCHOOL_COMPARE', schools: columns.map((c) => ({ id: c.school.id, name: c.school.name })) })}>
          <Phone className="i" aria-hidden /> {t('compare.consultAll', { n })}
        </Button>
      </div>
    </div>
  );
}
