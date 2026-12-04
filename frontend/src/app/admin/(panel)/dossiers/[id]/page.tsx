import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { RequireAccess } from '@/features/admin/shared/ui/access';
import { DossierDetailView } from '@/features/admin/dossiers/ui/dossier-detail-view';

export const metadata = adminMeta('dossiers');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DossierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  return <RequireAccess access="dossier:read"><Suspense><DossierDetailView id={id} /></Suspense></RequireAccess>;
}
