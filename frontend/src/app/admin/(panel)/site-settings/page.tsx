import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { SiteSettingsView } from '@/features/admin/site-settings/ui/site-settings-view';

export const metadata = adminMeta('siteSettings');

export default function SiteSettingsPage() {
  return <RequireAccess access="setting:read"><SiteSettingsView /></RequireAccess>;
}
