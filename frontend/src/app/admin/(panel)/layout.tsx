import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { getServerAccessToken } from '@/features/auth/infrastructure/supabase-server';
import { AdminPanel } from '@/features/admin/shared/ui/admin-panel';

export const dynamic = 'force-dynamic';

/** Server gate: no session cookie → login. Role/permissions are checked by GET /admin/auth/me (client) and every API call. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  if (!(await getServerAccessToken('admin'))) redirect(ADMIN_ROUTES.login);
  return <AdminPanel>{children}</AdminPanel>;
}
