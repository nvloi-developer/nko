'use client';
import type { ReactNode } from 'react';
import { Skeleton } from '@/shared/ui/states';
import { AdminSessionProvider } from '../application/admin-session-provider';
import { AdminShell } from './admin-shell';

/** Signed-in CMS frame: session (permissions) first, then the shell. */
export function AdminPanel({ children }: { children: ReactNode }) {
  return (
    <AdminSessionProvider fallback={<div style={{ padding: 40 }}><Skeleton style={{ height: 24, width: 240 }} /><Skeleton style={{ height: 320, marginTop: 20 }} /></div>}>
      <AdminShell>{children}</AdminShell>
    </AdminSessionProvider>
  );
}
