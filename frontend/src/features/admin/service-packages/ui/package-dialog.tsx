'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Plus, Trash2 } from 'lucide-react';
import type { Locale } from '@/shared/config/i18n';
import { TRACKS, type Track } from '@/shared/constants/enums';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { SortableList } from '@/features/admin/shared/ui/sortable-list';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { TranslationTabs } from '@/features/admin/shared/ui/translation-tabs';
import { emptyItem, missingPackageLocales, toForm, toPayload, validatePackage, type AdminServicePackage, type PackageForm, type PackageFormErrors } from '../domain/package-form';
import { packageRepository, packagesKey } from '../infrastructure/package.repository';

export function PackageDialog({ item, track, nextOrder, readOnly, onClose }: { item: AdminServicePackage | null; track: Track; nextOrder: number; readOnly: boolean; onClose: () => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const [f, setF] = useState<PackageForm>(() => toForm(item, track, nextOrder));
  const [lang, setLang] = useState<Locale>('vi');
  const [errors, setErrors] = useState<PackageFormErrors>({});
  const save = useAdminMutation((p: PackageForm) => (item ? packageRepository.update(item.id, toPayload(p)) : packageRepository.create(toPayload(p))), {
    success: t('common.saved'), invalidate: [packagesKey('STUDY_FROM_VN'), packagesKey('MAJOR_IN_KR')], onSuccess: onClose,
  });
  const submit = () => {
    const e = validatePackage(f);
    setErrors(e);
    if (Object.keys(e).length) { if (e.name || e.items) setLang('vi'); return; }
    save.mutate(f);
  };
  const setText = (k: 'name' | 'subtitle' | 'badge' | 'footnote', v: string) => setF((s) => ({ ...s, text: { ...s.text, [lang]: { ...s.text[lang], [k]: v } } }));
  const err = (k: keyof PackageFormErrors) => (errors[k] ? t(`packages.${errors[k]}` as 'packages.errCode') : undefined);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} className="wide" closeLabel={t('common.close')}
      title={readOnly ? t('packages.dialogView') : item ? t('packages.dialogEdit') : t('packages.dialogNew')}
      footer={readOnly ? undefined : <><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={save.isPending} onClick={submit}>{t('common.save')}</Button></>}>
      <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0 }}>
        <div className="f2">
          <Field label={t('packages.code')} error={err('code')}><input className="inp" style={{ fontFamily: 'monospace' }} placeholder={t('packages.codePh')} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></Field>
          <Field label={t('packages.track')}><select className="inp" value={f.track} onChange={(e) => setF({ ...f, track: e.target.value as Track })}>{TRACKS.map((x) => <option key={x} value={x}>{te(`track.${x}`)}</option>)}</select></Field>
        </div>
        <TranslationTabs value={lang} onChange={setLang} missing={missingPackageLocales(f)} invalid={errors.name || errors.items ? ['vi'] : []} />
        <p className="xs muted">{t('common.langHint')}</p>
        <Field label={t('packages.name')} error={lang === 'vi' ? err('name') : undefined}><input className="inp" lang={lang} value={f.text[lang].name} onChange={(e) => setText('name', e.target.value)} /></Field>
        <div className="f2">
          <Field label={t('packages.subtitle')}><input className="inp" lang={lang} value={f.text[lang].subtitle} onChange={(e) => setText('subtitle', e.target.value)} /></Field>
          <Field label={t('packages.badge')}><input className="inp" lang={lang} value={f.text[lang].badge} onChange={(e) => setText('badge', e.target.value)} /></Field>
        </div>
        <Field label={t('packages.footnote')} hint={t('packages.footnoteHint')}><input className="inp" lang={lang} maxLength={120} placeholder={lang === 'vi' ? undefined : f.text.vi.footnote} value={f.text[lang].footnote} onChange={(e) => setText('footnote', e.target.value)} /></Field>
        <b className="small">{t('packages.items')}</b>
        <SortableList items={f.items} disabled={readOnly} keyOf={(i) => i.key} onReorder={(items) => setF({ ...f, items })} render={(it, idx) => (
          <div className="row" style={{ gap: 6 }}>
            <input className="inp" lang={lang} aria-label={`${t('packages.itemPh')} ${idx + 1}`} placeholder={lang === 'vi' ? t('packages.itemPh') : it.text.vi} value={it.text[lang]}
              onChange={(e) => setF({ ...f, items: f.items.map((x) => (x.key === it.key ? { ...x, text: { ...x.text, [lang]: e.target.value } } : x)) })} />
            {!readOnly && <Button variant="outline" size="xs" aria-label={t('common.delete')} style={{ color: 'var(--danger)' }} onClick={() => setF({ ...f, items: f.items.filter((x) => x.key !== it.key) })}><Trash2 className="i" /></Button>}
          </div>
        )} />
        {errors.items && <div className="err" role="alert">{err('items')}</div>}
        {!readOnly && <Button variant="outline" size="xs" className="mt8" onClick={() => setF({ ...f, items: [...f.items, emptyItem()] })}><Plus className="i" aria-hidden /> {t('packages.addItem')}</Button>}
        <div className="row mt24"><Toggle checked={f.isHighlighted} label={t('packages.isHighlighted')} disabled={readOnly} onChange={(v) => setF({ ...f, isHighlighted: v })} /><span className="small bold">{t('packages.isHighlighted')}</span></div>
        <div className="row mt8"><Toggle checked={f.isPublished} label={t('packages.isPublished')} disabled={readOnly} onChange={(v) => setF({ ...f, isPublished: v })} /><span className="small bold">{t('packages.isPublished')}</span></div>
      </fieldset>
    </Dialog>
  );
}
