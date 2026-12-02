'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { LOCALES, type Locale } from '@/shared/config/i18n';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { SortableList } from '@/features/admin/shared/ui/sortable-list';
import { TranslationTabs } from '@/features/admin/shared/ui/translation-tabs';
import { emptyScholarship, type ScholarshipForm } from '../../domain/school-form';
import type { SchoolTabProps } from './tab-props';

const missingOf = (s: ScholarshipForm): Locale[] => LOCALES.filter((l) => l !== 'vi' && !s.text[l].name.trim());

/** Tab "Học bổng": drag/↑↓ to order, dialog with VI/KO/EN text. */
export function ScholarshipsTab({ f, update, readOnly }: SchoolTabProps) {
  const t = useTranslations('admin');
  const [editing, setEditing] = useState<ScholarshipForm | null>(null);
  const [toRemove, setToRemove] = useState<string | null>(null);
  const save = (s: ScholarshipForm) => {
    update((x) => ({ ...x, scholarships: x.scholarships.some((y) => y.key === s.key) ? x.scholarships.map((y) => (y.key === s.key ? s : y)) : [...x.scholarships, s] }));
    setEditing(null);
  };

  return (
    <div className="card" style={{ padding: 18 }}>
      <div className="row between">
        <b style={{ color: 'var(--heading)' }}>{t('scholarships.title')}</b>
        {!readOnly && <Button variant="dark" size="xs" onClick={() => setEditing(emptyScholarship())}><Plus className="i" aria-hidden /> {t('scholarships.add')}</Button>}
      </div>
      {f.scholarships.length === 0 ? <p className="small muted mt16">{t('scholarships.empty')}</p> : (
        <SortableList items={f.scholarships} disabled={readOnly} keyOf={(s) => s.key} onReorder={(scholarships) => update((x) => ({ ...x, scholarships }))} render={(s) => {
          const missing = missingOf(s);
          return (
            <div className="row between" style={{ gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <b>{s.text.vi.name}</b>
                <div className="xs muted">{[s.text.vi.criteria, s.discountPercent ? t('scholarships.discountLabel', { n: s.discountPercent }) : ''].filter(Boolean).join(' · ')}</div>
              </div>
              <div className="row" style={{ gap: 4, flex: 'none' }}>
                <span className="badge" title={missing.length ? t('common.langMissing') : undefined}>{LOCALES.filter((l) => !missing.includes(l)).map((l) => l.toUpperCase()).join(' · ')}</span>
                <Button variant="outline" size="xs" aria-label={readOnly ? t('common.view') : t('common.edit')} onClick={() => setEditing(s)}><Pencil className="i" /></Button>
                {!readOnly && <Button variant="outline" size="xs" style={{ color: 'var(--danger)' }} aria-label={t('common.delete')} onClick={() => setToRemove(s.key)}><Trash2 className="i" /></Button>}
              </div>
            </div>
          );
        }} />
      )}
      {editing && <ScholarshipDialog value={editing} isNew={!f.scholarships.some((s) => s.key === editing.key)} readOnly={readOnly} onSave={save} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!toRemove} onOpenChange={(v) => !v && setToRemove(null)} title={t('scholarships.removeT')} description={t('scholarships.removeD')}
        onConfirm={() => { update((x) => ({ ...x, scholarships: x.scholarships.filter((s) => s.key !== toRemove) })); setToRemove(null); }} />
    </div>
  );
}

function ScholarshipDialog({ value, isNew, readOnly, onSave, onClose }: { value: ScholarshipForm; isNew: boolean; readOnly: boolean; onSave: (s: ScholarshipForm) => void; onClose: () => void }) {
  const t = useTranslations('admin');
  const [s, setS] = useState<ScholarshipForm>(value);
  const [lang, setLang] = useState<Locale>('vi');
  const [nameErr, setNameErr] = useState(false);
  const setText = (k: 'name' | 'criteria' | 'benefit', v: string) => setS((x) => ({ ...x, text: { ...x.text, [lang]: { ...x.text[lang], [k]: v } } }));
  const ph = (k: 'name' | 'criteria' | 'benefit') => (lang === 'vi' ? undefined : s.text.vi[k] || undefined);
  const submit = () => {
    if (!s.text.vi.name.trim()) { setNameErr(true); setLang('vi'); return; }
    onSave(s);
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} closeLabel={t('common.close')} title={isNew ? t('scholarships.dialogNew') : t('scholarships.dialogEdit')}
      footer={readOnly ? undefined : <><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" onClick={submit}>{t('common.save')}</Button></>}>
      <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0 }}>
        <TranslationTabs value={lang} onChange={setLang} missing={missingOf(s)} invalid={nameErr ? ['vi'] : []} />
        <Field label={t('scholarships.name')} required={lang === 'vi'} error={lang === 'vi' && nameErr ? t('common.required') : undefined}>
          <input className="inp" lang={lang} placeholder={ph('name')} value={s.text[lang].name} onChange={(e) => setText('name', e.target.value)} />
        </Field>
        <Field label={t('scholarships.criteria')}><textarea className="inp" rows={2} lang={lang} placeholder={ph('criteria')} value={s.text[lang].criteria} onChange={(e) => setText('criteria', e.target.value)} /></Field>
        <Field label={t('scholarships.benefit')}><textarea className="inp" rows={2} lang={lang} placeholder={ph('benefit')} value={s.text[lang].benefit} onChange={(e) => setText('benefit', e.target.value)} /></Field>
        <Field label={t('scholarships.discount')}>
          <input className="inp" type="number" inputMode="numeric" min={0} max={100} value={s.discountPercent} onChange={(e) => setS({ ...s, discountPercent: e.target.value })} />
        </Field>
      </fieldset>
    </Dialog>
  );
}
