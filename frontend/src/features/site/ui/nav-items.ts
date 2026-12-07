import { ROUTES } from '@/shared/constants/routes';

/** Which top-level section a path belongs to (header menu + mobile tab bar highlight). */
export type NavSection = 'home' | 'packages' | 'schools' | 'posts' | 'about' | 'account' | null;
export function navSection(path: string): NavSection {
  if (path === ROUTES.home) return 'home';
  if (path.startsWith('/goi-dich-vu')) return 'packages';
  if (path.startsWith(ROUTES.schools) || path.startsWith(ROUTES.compare)) return 'schools';
  if (path.startsWith(ROUTES.posts)) return 'posts';
  if (path.startsWith(ROUTES.about)) return 'about';
  if ([ROUTES.account, ROUTES.login, ROUTES.register, ROUTES.favorites].some((r) => path.startsWith(r))) return 'account';
  return null;
}
