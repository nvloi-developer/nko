'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { Award, BedDouble, BookOpen, Check, ExternalLink, Image as ImageIcon, List, MapPin, School } from 'lucide-react';
import type { ReactNode } from 'react';
import { LOCALE_INTL, type Locale } from '@/shared/config/i18n';
import { formatKrw } from '@/shared/lib/format';
import type { SchoolDetail } from '../../domain/school.types';
import { defaultProgramLevel, lines, paragraphs, programLevels, type DetailTab } from '../../domain/school-detail';
import { TuitionAmount } from '../tuition-amount';
import { SchoolGrid } from '../school-grid';

const Gallery = dynamic(() => import('./school-gallery').then((m) => m.SchoolGallery), { ssr: false });

function H({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <h2 className="dp-h">{icon} {children}</h2>;
}

function Overview({ s }: { s: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  return (
    <>
      <H icon={<BookOpen className="i" aria-hidden />}>{t('overview')}</H>
      {paragraphs(s.overview ?? s.shortDescription).map((p, i) => <p key={i} className="mt8">{p}</p>)}
      {s.highlights.length > 0 && (
        <>
          <h3 className="mt24 dp-h3">{t('strengths')}</h3>
          <ul className="bul">{s.highlights.map((h) => <li key={h}><Check className="i" aria-hidden />{h}</li>)}</ul>
        </>
      )}
    </>
  );
}

function Programs({ s }: { s: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  const te = useTranslations('enums');
  const tc = useTranslations('schoolCard');
  const intl = LOCALE_INTL[useLocale() as Locale];
  const levels = programLevels(s.programs);
  const [level, setLevel] = useState(defaultProgramLevel(levels));
  const progs = s.programs.filter((p) => p.level === level);
  const levelLabel = (l: string) => (l === 'LANGUAGE' ? te('studyLevelFilter.LANGUAGE') : te(`studyLevel.${l as 'COLLEGE'}`));
  return (
    <>
      <H icon={<List className="i" aria-hidden />}>{t('programs')}</H>
      <div className="seg seg-sm" role="tablist" aria-label={t('pickTab')}>
        {levels.map((l) => (
          <a key={l} role="tab" tabIndex={0} aria-selected={l === level} className={l === level ? 'on' : undefined} onClick={() => setLevel(l)} onKeyDown={(e) => e.key === 'Enter' && setLevel(l)}>
            {levelLabel(l)} <span className="xs">({s.programs.filter((p) => p.level === l).length})</span>
          </a>
        ))}
      </div>
      <div className="tscroll mt16 panel-in" key={level}>
        <table className="t">
          <thead><tr><th>{t('major')}</th><th>{t('fee')}</th><th>{t('topikMin')}</th><th>{t('duration')}</th><th>{t('intakes')}</th><th>{t('lang')}</th></tr></thead>
          <tbody>
            {progs.map((p) => (
              <tr key={p.id}>
                <td>
                  <b style={{ color: 'var(--heading)' }}>{p.major?.name ?? p.name}</b>
                  {(p.level === 'MASTER' || p.level === 'DOCTOR') && <div className="xs muted">{te(`studyLevel.${p.level}`)}</div>}
                  {p.notes && <div className="xs muted">{p.notes}</div>}
                </td>
                <td>
                  <TuitionAmount krw={p.tuitionAmount} suffix={te(`tuitionPeriod.${p.tuitionPeriod}`)} />
                  {p.tuitionPeriod !== 'PER_YEAR' && <div className="xs muted">≈ {formatKrw(p.annualTuitionKrw, intl)}{tc('perYear')}</div>}
                </td>
                <td>{p.topikMin ? `TOPIK ${p.topikMin}` : tc('topikNone')}</td>
                <td>{p.durationMonths ? t('months', { n: p.durationMonths }) : '—'}</td>
                <td>{p.intakes.map((i) => te(`intake.${i}`)).join(', ')}</td>
                <td>{te(`instructionLanguage.${p.instructionLanguage}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {s.applicationFee != null && <p className="xs muted mt8">{t('appFee')}: <TuitionAmount krw={s.applicationFee} /></p>}
    </>
  );
}

function Admission({ s }: { s: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  return (
    <>
      <H icon={<Check className="i" aria-hidden />}>{t('admission')}</H>
      <ul className="bul">{lines(s.admissionRequirements).map((l, i) => <li key={i}><Check className="i" aria-hidden />{l}</li>)}</ul>
    </>
  );
}

function Scholarships({ s }: { s: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  return (
    <>
      <H icon={<Award className="i" aria-hidden />}>{t('scholar')}</H>
      {s.scholarships.map((sc) => (
        <div key={sc.id} className="schol">
          <div className="pc">{sc.discountPercent != null ? `${sc.discountPercent}%` : <Award className="i" aria-hidden />}</div>
          <div>
            <b style={{ color: 'var(--heading)' }}>{sc.name}</b>
            {sc.criteria && <div className="small"><span className="muted">{t('cond')}:</span> {sc.criteria}</div>}
            {(sc.benefit || sc.discountPercent != null) && <div className="small"><span className="muted">{t('benefit')}:</span> {sc.benefit ?? t('off', { v: sc.discountPercent ?? 0 })}</div>}
          </div>
        </div>
      ))}
    </>
  );
}

function Dorm({ s }: { s: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  return (
    <>
      <H icon={<BedDouble className="i" aria-hidden />}>{t('dorm')}</H>
      {paragraphs(s.dormitoryInfo).map((p, i) => <p key={i} className="mt8">{p}</p>)}
      <div className="row mt16 wrapf">
        <span className={`badge ${s.hasDormitory ? 'b-ok' : ''}`}>{s.hasDormitory ? t('dormYes') : t('dormNo')}</span>
        {s.hasDormitory && s.dormitoryFeeMin != null && (
          <span className="small">{t('dormFee')}: <TuitionAmount krw={s.dormitoryFeeMin} />{s.dormitoryFeeMax != null && s.dormitoryFeeMax !== s.dormitoryFeeMin && <> – <TuitionAmount krw={s.dormitoryFeeMax} /></>}</span>
        )}
      </div>
    </>
  );
}

function Location({ s }: { s: SchoolDetail }) {
  const t = useTranslations('schoolDetail');
  return (
    <>
      <H icon={<MapPin className="i" aria-hidden />}>{t('location')}</H>
      {s.address && <p><span className="muted">{t('addr')}:</span> {s.address}</p>}
      {s.googleMapsUrl && <a className="btn btn-out btn-sm mt16" href={s.googleMapsUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="i" aria-hidden /> {t('maps')}</a>}
    </>
  );
}

export function DetailPanel({ s, tab }: { s: SchoolDetail; tab: DetailTab }) {
  const t = useTranslations('schoolDetail');
  switch (tab) {
    case 'overview': return <Overview s={s} />;
    case 'programs': return <Programs s={s} />;
    case 'admission': return <Admission s={s} />;
    case 'scholar': return <Scholarships s={s} />;
    case 'dorm': return <Dorm s={s} />;
    case 'gallery': return <><H icon={<ImageIcon className="i" aria-hidden />}>{t('gallery')}</H><Gallery media={s.media} schoolName={s.name} /></>;
    case 'location': return <Location s={s} />;
    case 'similar': return <><H icon={<School className="i" aria-hidden />}>{t('similar')}</H><SchoolGrid schools={s.similarSchools} className="grid g3 sim" /></>;
  }
}
