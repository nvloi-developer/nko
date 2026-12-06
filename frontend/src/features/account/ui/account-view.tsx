'use client';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Bookmark, FolderOpen, LogOut, Star, User } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { LOCALES, LOCALE_LABELS } from '@/shared/config/i18n';
import { ROUTES } from '@/shared/constants/routes';
import { useErrorMessage } from '@/shared/api/use-error-message';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Skeleton } from '@/shared/ui/states';
import { useToast } from '@/shared/ui/toast';
import { useAuth } from '@/features/auth/application/auth-provider';
import { loginHref } from '@/features/auth/domain/next-path';
import { ProfileTypePicker } from '@/features/auth/ui/profile-type-picker';
import { useFavorites } from '@/features/favorites/application/favorites-provider';
import { PageHead } from '@/features/site/ui/page-head';
import { useSavedPosts } from '@/features/posts/application/saved-posts-provider';
import { SavedPostsPanel } from '@/features/posts/ui/saved-posts-panel';
import type { Profile } from '../domain/profile.types';
import { initials, profileFormSchema, toFormValues, toUpdateInput, type ProfileFormValues } from '../domain/profile-form';
import { profileRepository } from '../infrastructure/profile.repository';
import { MyDossiers } from './my-dossiers';

/** /tai-khoan — signed-in only: side menu (profile · study-abroad file · saved articles · favorites · logout) + the chosen section (?tab=ho-so | da-luu). */
export function AccountView() {
  const t = useTranslations();
  const { status, profile } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === 'guest' || status === 'locked') router.replace(loginHref(ROUTES.login, ROUTES.account));
  }, [status, router]);

  return (
    <>
      <PageHead crumbs={[t('account.title')]} title={t('account.title')} />
      <div className="wrap acc">
        {profile ? <AccountBody profile={profile} /> : (
          <>
            <Skeleton style={{ height: 220 }} />
            <Skeleton style={{ height: 420 }} />
          </>
        )}
      </div>
    </>
  );
}

function AccountBody({ profile }: { profile: Profile }) {
  const t = useTranslations();
  const { signOut } = useAuth();
  const { ids } = useFavorites();
  const toast = useToast();
  const router = useRouter();
  const { ids: savedIds } = useSavedPosts();
  const tab = useSearchParams().get('tab');
  const dossierTab = tab === 'ho-so';
  const savedTab = tab === 'da-luu';
  const profileTab = !dossierTab && !savedTab;
  const logout = async () => {
    await signOut();
    toast.show(t('toast.logout'), 'success');
    router.replace(ROUTES.home);
  };
  return (
    <>
      <aside className="card side" style={{ padding: 14, alignSelf: 'start' }} aria-label={t('account.title')}>
        <div className="row" style={{ padding: '6px 6px 14px' }}>
          <div className="avatar" aria-hidden>{initials(profile.fullName || profile.email)}</div>
          <div><div className="xs muted">{t('account.hi')}</div><b style={{ color: 'var(--heading)' }}>{profile.fullName || profile.email}</b></div>
        </div>
        <Link href={ROUTES.account} className={profileTab ? 'on' : undefined} aria-current={profileTab ? 'page' : undefined}><User className="i" aria-hidden /> {t('account.profile')}</Link>
        <Link href={ROUTES.accountDossiers} className={dossierTab ? 'on' : undefined} aria-current={dossierTab ? 'page' : undefined}><FolderOpen className="i" aria-hidden /> {t('myDossier.tab')}</Link>
        <Link href={ROUTES.accountSaved} className={savedTab ? 'on' : undefined} aria-current={savedTab ? 'page' : undefined}><Bookmark className="i" aria-hidden /> {t('posts.savedShelf')} <span className="badge b-brand" style={{ marginLeft: 'auto' }}>{savedIds.length}</span></Link>
        <Link href={ROUTES.favorites}><Star className="i" aria-hidden /> {t('account.favs')} <span className="badge b-brand" style={{ marginLeft: 'auto' }}>{ids.length}</span></Link>
        <button type="button" onClick={logout} style={{ color: 'var(--danger)' }}><LogOut className="i" aria-hidden /> {t('account.logout')}</button>
      </aside>
      {dossierTab ? <MyDossiers /> : savedTab ? <SavedPostsPanel /> : <ProfileForm profile={profile} />}
    </>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const t = useTranslations();
  const { setProfile } = useAuth();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const path = usePathname();
  const [saving, setSaving] = useState(false);
  const { register, control, handleSubmit, reset, formState: { errors, isDirty } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toFormValues(profile),
  });
  const err = (m?: string) => (m ? t(m as 'auth.nameInvalid') : undefined);

  const onSubmit = handleSubmit(async (v) => {
    setSaving(true);
    try {
      const p = await profileRepository.update(toUpdateInput(v));
      setProfile(p);
      reset(toFormValues(p));
      toast.show(t('account.saved'), 'success');
      // Preferred language changed → show the site in it right away.
      if (p.preferredLocale !== profile.preferredLocale) router.replace(path, { locale: p.preferredLocale });
    } catch (e) {
      toast.show(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  });

  return (
    <div className="card" style={{ padding: 26 }}>
      <h2 style={{ fontSize: 20, color: 'var(--heading)' }}>{t('account.profile')}</h2>
      <form className="mt16" onSubmit={onSubmit} noValidate>
        <div className="f2">
          <Field label={t('leadForm.name')} error={err(errors.fullName?.message)}><input className="inp" autoComplete="name" {...register('fullName')} /></Field>
          <Field label={t('leadForm.phone')} error={err(errors.phone?.message)}><input className="inp" type="tel" inputMode="tel" autoComplete="tel" {...register('phone')} /></Field>
        </div>
        <Field label={t('auth.email')} hint={t('account.emailNote')}><input className="inp" value={profile.email} disabled readOnly style={{ opacity: 0.7 }} /></Field>
        <div className="field">
          <span className="field-label" id="acc-ptype">{t('auth.ptype')}</span>
          <Controller control={control} name="profileType" render={({ field }) => <ProfileTypePicker value={field.value} onChange={field.onChange} name="profileType" labelledBy="acc-ptype" />} />
          <div className="hint">{t('account.ptypeNote')}</div>
        </div>
        <Field label={t('account.lang')}>
          <select className="inp" style={{ maxWidth: 260 }} {...register('preferredLocale')}>
            {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_LABELS[l]}</option>)}
          </select>
        </Field>
        <Button type="submit" className="mt8" loading={saving} disabled={!isDirty}>{t('account.save')}</Button>
      </form>
    </div>
  );
}
