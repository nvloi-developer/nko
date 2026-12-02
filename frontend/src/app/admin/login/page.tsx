import { Suspense } from 'react';
import { adminMeta } from '@/features/admin/shared/ui/admin-meta';
import { AdminLoginForm } from '@/features/admin/shared/ui/admin-login-form';

export const metadata = adminMeta('login');

export default function AdminLoginPage() {
  return <Suspense><AdminLoginForm /></Suspense>;
}
