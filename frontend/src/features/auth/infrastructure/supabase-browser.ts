'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { publicEnv } from '@/shared/config/env';

let client: SupabaseClient | null = null;

/** Supabase is used for Auth only (nko-auth §2). Session lives in cookies managed by @supabase/ssr. */
export function getSupabaseBrowser(): SupabaseClient {
  client ??= createBrowserClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return client;
}
