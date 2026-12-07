import type { Locale } from '@/shared/config/i18n';

export type Messages = typeof import('../../messages/vi.json');
export type AdminMessages = typeof import('../../messages/admin/vi.json');

export async function loadMessages(locale: Locale): Promise<Messages> {
  return (await import(`../../messages/${locale}.json`)).default as Messages;
}

/** Website client bundle: every site namespace (the CMS `admin` namespace lives in its own file). */
export function pickSiteMessages(m: Messages): Messages {
  return m;
}

/** CMS (/admin, Vietnamese only): its own namespace + the shared enums/errors/common labels (+ Cẩm nang stage names). */
export async function loadAdminMessages() {
  const [site, admin] = await Promise.all([loadMessages('vi'), import('../../messages/admin/vi.json').then((x) => x.default as AdminMessages)]);
  // home.stats/home.band: number labels shown beside the inputs in CMS › Cấu hình website.
  return { admin, enums: site.enums, errors: site.errors, common: site.common, posts: site.posts, home: { stats: site.home.stats, band: site.home.band } };
}
