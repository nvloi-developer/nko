'use client';
import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';

/** Every delete/lock asks first (nko-cms-admin §4). */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, loading, tone = 'danger' }: {
  open: boolean; onOpenChange: (v: boolean) => void; title: ReactNode; description: ReactNode; confirmLabel?: string; onConfirm: () => void; loading?: boolean; tone?: 'danger' | 'primary';
}) {
  const t = useTranslations('admin.common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} closeLabel={t('close')} className="confirm" bodyClassName="small"
      footer={<><Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>{t('cancel')}</Button><Button variant={tone === 'danger' ? 'danger' : 'primary'} size="sm" loading={loading} onClick={onConfirm}>{confirmLabel ?? t('delete')}</Button></>}>
      {description}
    </Dialog>
  );
}
