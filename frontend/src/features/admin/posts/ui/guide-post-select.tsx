'use client';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { postRepository } from '../infrastructure/post.repository';

/** Dossier status → Cẩm nang article shown to the student at that step (published posts only). */
export function GuidePostSelect({ value, onChange, label }: { value: string | null; onChange: (id: string | null) => void; label: string }) {
  const t = useTranslations('admin.posts');
  const q = useQuery({ queryKey: ['admin', 'posts', 'options', ''], queryFn: () => postRepository.options(''), staleTime: 5 * 60_000 });
  const list = q.data ?? [];
  const known = !value || list.some((p) => p.id === value);
  return (
    <select className="inp" style={{ padding: '5px 8px', fontSize: 13, minWidth: 180, maxWidth: 240 }} aria-label={label} value={value ?? ''} disabled={q.isPending}
      onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{t('guideNone')}</option>
      {!known && <option value={value!}>{t('guideUnpublished')}</option>}
      {list.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
    </select>
  );
}
