'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Download } from 'lucide-react';
import { browserDownload } from '@/shared/api/browser-api';
import type { RequestOptions } from '@/shared/api/http';
import { useErrorMessage } from '@/shared/api/use-error-message';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';

/** Excel export of the current filter (backend streams the .xlsx and writes the EXPORT audit row). */
export function ExportButton({ path, query, fallbackName }: { path: string; query: RequestOptions['query']; fallbackName: string }) {
  const t = useTranslations('admin.common');
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const { blob, fileName } = await browserDownload(path, query);
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: fileName ?? fallbackName });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.show(t('exported'), 'success');
    } catch (e) {
      toast.show(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return <Button variant="outline" size="sm" onClick={run} loading={busy}><Download className="i" aria-hidden /> {busy ? t('exporting') : t('exportExcel')}</Button>;
}
