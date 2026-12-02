'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Locale } from '@/shared/config/i18n';
import { INSTRUCTION_LANGUAGES, INTAKE_MONTHS, STUDY_LEVELS, TOPIK_LEVELS, TUITION_PERIODS, type InstructionLanguage, type IntakeMonth, type StudyLevel, type TuitionPeriod } from '@/shared/constants/enums';
import { formatNumber, krwToVnd } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { TranslationTabs } from '@/features/admin/shared/ui/translation-tabs';
import { LOCALES } from '@/shared/config/i18n';
import { annualTuition, emptyProgram, validateProgram, type ProgramForm } from '../../domain/school-form';
import type { Option, SchoolTabProps } from './tab-props';

const nf = (n: number) => formatNumber(n, 'vi-VN');

/** Tab "Chương trình đào tạo": table + add/edit dialog; annual tuition shown as the DB computes it. */
export function ProgramsTab({ f, update, readOnly, majors }: SchoolTabProps & { majors: Option[] }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const [editing, setEditing] = useState<ProgramForm | null>(null);
  const [toRemove, setToRemove] = useState<string | null>(null);
  const majorName = (id: string) => majors.find((m) => m.value === id)?.label ?? '—';
  const save = (p: ProgramForm) => {
    update((s) => ({ ...s, programs: s.programs.some((x) => x.key === p.key) ? s.programs.map((x) => (x.key === p.key ? p : x)) : [...s.programs, p] }));
    setEditing(null);
  };
  const patch = (key: string, v: Partial<ProgramForm>) => update((s) => ({ ...s, programs: s.programs.map((x) => (x.key === key ? { ...x, ...v } : x)) }));

  return (
    <div className="card">
      <div className="row between" style={{ padding: 14 }}>
        <b style={{ color: 'var(--heading)' }}>{t('programs.count', { n: f.programs.length })}</b>
        {!readOnly && <Button variant="dark" size="xs" onClick={() => setEditing(emptyProgram())}><Plus className="i" aria-hidden /> {t('programs.add')}</Button>}
      </div>
      {f.programs.length === 0 ? <p className="small muted" style={{ padding: '0 14px 14px' }}>{t('programs.empty')}</p> : (
        <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
          <table className="t">
            <thead><tr>
              <th>{t('programs.level')}</th><th>{t('programs.major')}</th><th>{t('programs.tuition')}</th><th>{t('programs.annual')}</th><th>{t('programs.topik')}</th>
              <th>{t('programs.duration')}</th><th>{t('programs.intakes')}</th><th>{t('programs.language')}</th><th>{t('programs.active')}</th><th><span className="sr-only">{t('common.actions')}</span></th>
            </tr></thead>
            <tbody>
              {f.programs.map((p) => {
                const fee = Number(p.tuitionAmount) || 0;
                return (
                  <tr key={p.key}>
                    <td>{te(`studyLevel.${p.level}`)}{p.text.vi.name && <div className="xs muted">{p.text.vi.name}</div>}</td>
                    <td>{p.level === 'LANGUAGE' ? <span className="muted">{t('programs.majorLanguage')}</span> : majorName(p.majorId)}</td>
                    <td>{nf(fee)} ₩ <span className="xs muted">{te(`tuitionPeriod.${p.tuitionPeriod}`)}</span></td>
                    <td><b>{nf(annualTuition(fee, p.tuitionPeriod))} ₩</b></td>
                    <td>{p.topikMin ? `TOPIK ${p.topikMin}` : t('programs.topikNone')}</td>
                    <td>{p.durationMonths ? t('programs.months', { n: p.durationMonths }) : '—'}</td>
                    <td className="small">{p.intakes.map((i) => te(`intake.${i}`)).join(', ')}</td>
                    <td className="small">{te(`instructionLanguage.${p.instructionLanguage}`)}</td>
                    <td><Toggle checked={p.isActive} label={t('programs.active')} disabled={readOnly} onChange={(v) => patch(p.key, { isActive: v })} /></td>
                    <td>
                      <div className="row" style={{ gap: 4 }}>
                        <Button variant="outline" size="xs" aria-label={readOnly ? t('common.view') : t('common.edit')} onClick={() => setEditing(p)}><Pencil className="i" /></Button>
                        {!readOnly && <Button variant="outline" size="xs" style={{ color: 'var(--danger)' }} aria-label={t('common.delete')} onClick={() => setToRemove(p.key)}><Trash2 className="i" /></Button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="xs muted" style={{ padding: '10px 14px' }}>{t('programs.tableNote')}</p>
      {editing && <ProgramDialog value={editing} isNew={!f.programs.some((x) => x.key === editing.key)} majors={majors} readOnly={readOnly} onSave={save} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!toRemove} onOpenChange={(v) => !v && setToRemove(null)} title={t('programs.removeT')} description={t('programs.removeD')} confirmLabel={t('common.delete')}
        onConfirm={() => { update((s) => ({ ...s, programs: s.programs.filter((x) => x.key !== toRemove) })); setToRemove(null); }} />
    </div>
  );
}

function ProgramDialog({ value, isNew, majors, readOnly, onSave, onClose }: { value: ProgramForm; isNew: boolean; majors: Option[]; readOnly: boolean; onSave: (p: ProgramForm) => void; onClose: () => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const [p, setP] = useState<ProgramForm>(value);
  const [lang, setLang] = useState<Locale>('vi');
  const [errors, setErrors] = useState<ReturnType<typeof validateProgram>>({});
  const fee = Number(p.tuitionAmount) || 0;
  const annual = annualTuition(fee, p.tuitionPeriod);
  const setText = (k: 'name' | 'notes', v: string) => setP((s) => ({ ...s, text: { ...s.text, [lang]: { ...s.text[lang], [k]: v } } }));
  const toggleIntake = (i: IntakeMonth) => setP((s) => ({ ...s, intakes: s.intakes.includes(i) ? s.intakes.filter((x) => x !== i) : INTAKE_MONTHS.filter((x) => x === i || s.intakes.includes(x)) }));
  const err = (k: keyof typeof errors) => (errors[k] ? (errors[k] === 'required' ? t('common.required') : t(`programs.${errors[k]}` as 'programs.errMajor')) : undefined);
  const submit = () => {
    const e = validateProgram(p);
    setErrors(e);
    if (!Object.keys(e).length) onSave(p);
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} className="wide" closeLabel={t('common.close')} title={isNew ? t('programs.dialogNew') : t('programs.dialogEdit')}
      footer={readOnly ? undefined : <><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" onClick={submit}>{t('common.save')}</Button></>}>
      <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0 }}>
        <div className="f2">
          <Field label={t('programs.level')} required>
            <select className="inp" value={p.level} onChange={(e) => { const level = e.target.value as StudyLevel; setP((s) => ({ ...s, level, majorId: level === 'LANGUAGE' ? '' : s.majorId })); }}>
              {STUDY_LEVELS.map((l) => <option key={l} value={l}>{te(`studyLevel.${l}`)}</option>)}
            </select>
          </Field>
          <Field label={t('programs.major')} required={p.level !== 'LANGUAGE'} error={err('majorId')} labelExtra={<span className="xs muted"> ({t('programs.majorHint')})</span>}>
            <select className="inp" value={p.majorId} disabled={p.level === 'LANGUAGE'} onChange={(e) => setP({ ...p, majorId: e.target.value })}>
              <option value="">{p.level === 'LANGUAGE' ? t('programs.majorLanguage') : t('programs.majorPh')}</option>
              {majors.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
        </div>
        <div className="f2">
          <Field label={t('programs.tuition')} required error={err('tuitionAmount')}>
            <input className="inp" type="number" inputMode="numeric" min={0} step={10000} value={p.tuitionAmount} onChange={(e) => setP({ ...p, tuitionAmount: e.target.value })} />
          </Field>
          <Field label={t('programs.period')}>
            <select className="inp" value={p.tuitionPeriod} onChange={(e) => setP({ ...p, tuitionPeriod: e.target.value as TuitionPeriod })}>
              {TUITION_PERIODS.map((x) => <option key={x} value={x}>{te(`tuitionPeriod.${x}`).replace(/^\//, '')}</option>)}
            </select>
          </Field>
        </div>
        {fee > 0 && <div className="hint" style={{ margin: '-6px 0 12px' }}>{t('programs.annualHint', { krw: nf(annual), vnd: nf(krwToVnd(annual)) })}</div>}
        <div className="f2">
          <Field label={t('programs.topik')}>
            <select className="inp" value={p.topikMin} onChange={(e) => setP({ ...p, topikMin: Number(e.target.value) })}>
              {TOPIK_LEVELS.map((n) => <option key={n} value={n}>{n ? `TOPIK ${n}` : t('programs.topikNone')}</option>)}
            </select>
          </Field>
          <Field label={t('programs.duration')}>
            <input className="inp" type="number" inputMode="numeric" min={1} value={p.durationMonths} onChange={(e) => setP({ ...p, durationMonths: e.target.value })} />
          </Field>
        </div>
        <div className="field">
          <span className="field-label">{t('programs.intakes')}</span>
          <div className="row wrapf" role="group" aria-label={t('programs.intakes')}>
            {INTAKE_MONTHS.map((i) => (
              <label key={i} className={`chip ${p.intakes.includes(i) ? 'on' : ''}`} style={{ cursor: readOnly ? 'default' : 'pointer' }}>
                <input type="checkbox" className="sr-only" checked={p.intakes.includes(i)} onChange={() => toggleIntake(i)} />{te(`intake.${i}`)}
              </label>
            ))}
          </div>
          {errors.intakes && <div className="err" role="alert">{err('intakes')}</div>}
        </div>
        <Field label={t('programs.language')}>
          <select className="inp" value={p.instructionLanguage} onChange={(e) => setP({ ...p, instructionLanguage: e.target.value as InstructionLanguage })}>
            {INSTRUCTION_LANGUAGES.map((x) => <option key={x} value={x}>{te(`instructionLanguage.${x}`)}</option>)}
          </select>
        </Field>
        <div className="mt16"><TranslationTabs value={lang} onChange={setLang} missing={LOCALES.filter((l) => l !== 'vi' && !!p.text.vi.name.trim() && !p.text[l].name.trim())} /></div>
        <Field label={t('programs.displayName')}>
          <input className="inp" lang={lang} placeholder={lang === 'vi' ? t('programs.displayNamePh') : p.text.vi.name || undefined} value={p.text[lang].name} onChange={(e) => setText('name', e.target.value)} />
        </Field>
        <Field label={t('programs.notes')}>
          <textarea className="inp" rows={2} lang={lang} placeholder={lang === 'vi' ? undefined : p.text.vi.notes || undefined} value={p.text[lang].notes} onChange={(e) => setText('notes', e.target.value)} />
        </Field>
      </fieldset>
    </Dialog>
  );
}
