'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog } from '@/shared/ui/dialog';
import type { LeadContext } from '../domain/lead';
import { LeadForm } from './lead-form';

export function LeadDialog({ context, onClose }: { context: LeadContext; onClose: () => void }) {
  const t = useTranslations();
  const [open, setOpen] = useState(true);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => { setOpen(v); if (!v) setTimeout(onClose, 200); }}
      title={context.servicePackage ? t('packages.dialogTitle') : context.post?.author ? t('leadForm.askAuthor', { name: context.post.author }) : t('leadForm.dialogTitle')}
      closeLabel={t('common.close')}
    >
      <LeadForm idPrefix="dlg" {...context} />
    </Dialog>
  );
}
