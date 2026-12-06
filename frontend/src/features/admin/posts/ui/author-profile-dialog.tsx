'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { UserRound } from 'lucide-react';
import { initials } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { ImageField } from '@/features/admin/shared/ui/image-field';
import { postKeys, postRepository } from '../infrastructure/post.repository';

/** "Hồ sơ tác giả của tôi": nickname, role and years shown on every article the admin writes. */
export function AuthorProfileButton() {
  const t = useTranslations('admin.posts');
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}><UserRound className="i" aria-hidden /> {t('authorProfile')}</Button>
      {open && <AuthorProfileDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AuthorProfileDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations('admin');
  const q = useQuery({ queryKey: postKeys.author, queryFn: postRepository.authorProfile });
  const [nickname, setNickname] = useState('');
  const [title, setTitle] = useState('');
  const [years, setYears] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  useEffect(() => {
    if (!q.data) return;
    setNickname(q.data.nickname ?? '');
    setTitle(q.data.authorTitle ?? '');
    setYears(q.data.yearsExperience == null ? '' : String(q.data.yearsExperience));
    setAvatar(q.data.avatarUrl);
  }, [q.data]);
  const save = useAdminMutation(() => postRepository.updateAuthorProfile({
    nickname: nickname.trim() || null, authorTitle: title.trim() || null, yearsExperience: years === '' ? null : Math.max(0, Math.min(60, Number(years) || 0)), avatarUrl: avatar,
  }), { success: t('posts.authorSaved'), invalidate: [postKeys.author], onSuccess: onClose });
  const shown = nickname.trim() || q.data?.fullName || '';

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('posts.authorProfile')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={save.isPending} disabled={!q.data} onClick={() => save.mutate(undefined)}>{t('common.save')}</Button></>}>
      <p className="small muted" style={{ marginTop: 0 }}>{t('posts.authorHint')}</p>
      <div className="f2">
        <Field label={t('posts.nickname')} hint={t('posts.nicknameHint')}><input className="inp" maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder={q.data?.fullName} /></Field>
        <Field label={t('posts.years')}><input className="inp" type="number" min={0} max={60} value={years} onChange={(e) => setYears(e.target.value)} /></Field>
      </div>
      <Field label={t('posts.authorTitle')}><input className="inp" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('posts.authorTitlePh')} /></Field>
      <div style={{ maxWidth: 200 }}><ImageField label={t('posts.avatar')} value={avatar} onChange={setAvatar} square /></div>
      <div className="authorc mt16">
        <span className="ava l" aria-hidden>{initials(shown)}</span>
        <div className="grow"><b>{shown}</b><small>{[title.trim(), years !== '' ? t('posts.yearsAtNko', { n: Number(years) || 0 }) : ''].filter(Boolean).join(' · ')}</small></div>
      </div>
    </Dialog>
  );
}
