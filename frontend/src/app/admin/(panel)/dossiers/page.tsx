import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { DossiersView } from '@/features/admin/dossiers/ui/dossiers-view';

export const metadata = adminMeta('dossiers');

export default function DossiersPage() {
  return <RequireAccess access="dossier:read"><Suspense><DossiersView /></Suspense></RequireAccess>;
}
