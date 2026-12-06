'use client';
import type { ReactNode } from 'react';
import { QueryProvider } from '@/shared/api/query-provider';
import { ToastProvider } from '@/shared/ui/toast';
import { AuthProvider } from '@/features/auth/application/auth-provider';
import { FavoritesProvider } from '@/features/favorites/application/favorites-provider';
import { CompareProvider } from '@/features/school-compare/application/compare-provider';
import { LeadDialogProvider } from '@/features/leads/application/lead-dialog-provider';
import { SavedPostsProvider } from '@/features/posts/application/saved-posts-provider';

/** Client state for the website, composed once (order = dependency order). */
export function SiteProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <ToastProvider>
        <AuthProvider>
          <FavoritesProvider>
            <CompareProvider>
              <SavedPostsProvider>
                <LeadDialogProvider>{children}</LeadDialogProvider>
              </SavedPostsProvider>
            </CompareProvider>
          </FavoritesProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryProvider>
  );
}
