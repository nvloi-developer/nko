'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { toLocalInput } from '../domain/post-admin';

/** "Hẹn giờ đăng": local date + time, at least a few minutes ahead (the API needs > 1 minute). */
export function ScheduleDialog({ onClose, onConfirm, loading, confirmLabel }: { onClose: () => void; onConfirm: (at: Date) => void; loading?: boolean; confirmLabel: string }) {
  const t = useTranslations('admin');
  const tomorrow8 = new Date();
  tomorrow8.setDate(tomorrow8.getDate() + 1);
  tomorrow8.setHours(8, 0, 0, 0);
  const [v, setV] = useState(toLocalInput(tomorrow8));
  const at = new Date(v);
  const bad = Number.isNaN(at.getTime()) || at.getTime() < Date.now() + 5 * 60_000;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t('posts.scheduleT')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" disabled={bad} loading={loading} onClick={() => onConfirm(at)}>{confirmLabel}</Button></>}>
      <Field label={t('posts.scheduleAt')} error={bad ? t('posts.scheduleBad') : undefined}><input className="inp" type="datetime-local" value={v} min={toLocalInput(new Date())} onChange={(e) => setV(e.target.value)} /></Field>
      <p className="small muted">{t('posts.scheduleD')}</p>
    </Dialog>
  );
}

/** "Trả lại cho tác giả": the note is required and shown to the author. */
export function ReturnDialog({ onClose, onConfirm, loading }: { onClose: () => void; onConfirm: (note: string) => void; loading?: boolean }) {
  const t = useTranslations('admin');
  const [note, setNote] = useState('');
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t('posts.returnT')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button variant="danger" size="sm" disabled={!note.trim()} loading={loading} onClick={() => onConfirm(note.trim())}>{t('posts.return')}</Button></>}>
      <Field label={t('posts.returnNote')} required><textarea className="inp" rows={4} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('posts.returnPh')} /></Field>
      <p className="small muted">{t('posts.returnD')}</p>
    </Dialog>
  );
}
