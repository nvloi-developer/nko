'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from '@/shared/config/env';
import { AUTH_COOKIE_NAME, realmOfPath, type AuthRealm } from '../domain/auth-realm';

const clients: Partial<Record<AuthRealm, SupabaseClient>> = {};

/**
 * Supabase is used for Auth only (nko-auth §2). One client per realm, each with its own session cookie
 * (see auth-realm.ts). Without an explicit realm the current page decides: /admin → CMS, else website.
 */
export function getSupabaseBrowser(realm: AuthRealm = realmOfPath(window.location.pathname)): SupabaseClient {
  clients[realm] ??= createBrowserClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: { name: AUTH_COOKIE_NAME[realm] },
    isSingleton: false,
  });
  return clients[realm];
}
