'use client';
import { useTranslations } from 'next-intl';
import { Box, Columns3, Home, Info, School, Star, User, Newspaper } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { Sheet } from '@/shared/ui/sheet';
import { Button } from '@/shared/ui/button';
import { useAuth } from '@/features/auth/application/auth-provider';
import { useFavorites } from '@/features/favorites/application/favorites-provider';
import { useCompare } from '@/features/school-compare/application/compare-provider';
import { compareHref } from '@/features/school-compare/application/compare-href';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';

export function MobileMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const t = useTranslations();
  const { status } = useAuth();
  const { ids } = useFavorites();
  const { items } = useCompare();
  const lead = useLeadDialog();
  const close = () => onOpenChange(false);
  const L = (href: string, icon: ReactNode, label: string) => (
    <Link href={href} className="row" style={{ padding: '12px 4px', borderBottom: '1px solid var(--line)', fontWeight: 600 }} onClick={close}>{icon}{label}</Link>
  );
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('nav.menu')}
      closeLabel={t('common.close')}
      footer={<Button block onClick={() => { close(); lead.open({ source: 'HOME_HERO' }); }}>{t('nav.book')}</Button>}
    >
      <div style={{ padding: '6px 18px' }}>
        {L(ROUTES.home, <Home className="i" aria-hidden />, t('nav.home'))}
        {L(ROUTES.packages('STUDY_FROM_VN'), <Box className="i" aria-hidden />, `${t('nav.packages')} · ${t('nav.pkgVn')}`)}
        {L(ROUTES.packages('MAJOR_IN_KR'), <Box className="i" aria-hidden />, `${t('nav.packages')} · ${t('nav.pkgKr')}`)}
        {L(ROUTES.schools, <School className="i" aria-hidden />, t('nav.schools'))}
        {L(ROUTES.posts, <Newspaper className="i" aria-hidden />, t('nav.posts'))}
        {L(ROUTES.about, <Info className="i" aria-hidden />, t('nav.about'))}
        {L(ROUTES.favorites, <Star className="i" aria-hidden />, `${t('nav.fav')} (${ids.length})`)}
        {L(compareHref(items), <Columns3 className="i" aria-hidden />, `${t('nav.compare')} (${items.length})`)}
        {L(status === 'authenticated' ? ROUTES.account : ROUTES.login, <User className="i" aria-hidden />, status === 'authenticated' ? t('nav.account') : t('nav.login'))}
      </div>
    </Sheet>
  );
}
