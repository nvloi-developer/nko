import Link from 'next/link';
import admin from '../../../messages/admin/vi.json';
import { ADMIN_ROUTES } from '@/shared/constants/routes';

/** 404 inside the CMS (bad id in /admin/schools/[id], unknown /admin/* path). */
export default function AdminNotFound() {
  return (
    <main className="card" style={{ maxWidth: 520, margin: '10vh auto', padding: 28, textAlign: 'center' }}>
      <h1 style={{ color: 'var(--heading)' }}>{admin.notFound.title}</h1>
      <p className="muted mt8">{admin.notFound.desc}</p>
      <Link className="btn btn-dark btn-sm mt16" href={ADMIN_ROUTES.dashboard}>{admin.notFound.back}</Link>
    </main>
  );
}
