import { PrismaClient } from '@prisma/client';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type L3 = { vi: string; ko: string; en: string };
export type Lang = keyof L3;
export const LOCALES: Lang[] = ['vi', 'ko', 'en'];

export interface SeedProgram { level: string; major: string | null; fee: number; period: string; topik: number; months: number; intakes: string[]; lang: string }
export interface SeedSchoolLocale { name: string; overview: string; highlights: string[]; admissionByLevel: Record<string, string[]>; dorm: string; gallery: string[] }
/** One school ready to write — curated (seed-data.json) and generated schools share this shape. */
export interface SeedSchool {
  slug: string; ko: string; region: string; city: string; addr: string; tier: string | null; own: string; founded: number;
  students: number; intl: number; dorm: boolean; dormFee: [number, number] | null; appFee: number; featured: number; web: string;
  pr: SeedProgram[]; scholarships: { key: string; pct: number; n: L3; c: L3 }[];
  loc: Record<Lang, SeedSchoolLocale>;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}
export interface SeedData {
  regions: { code: string; n: L3; active?: boolean }[];
  majors: { code: string; n: L3; active?: boolean }[];
  packages: Record<'STUDY_FROM_VN' | 'MAJOR_IN_KR', { code: string; hl: boolean; n: L3; items: L3[] }[]>;
  schools: SeedSchool[];
}

export const prisma = new PrismaClient();
export const seedData = JSON.parse(readFileSync(join(__dirname, '..', '..', 'seed-data.json'), 'utf8')) as SeedData;

/** Service-role client when real Supabase keys are set; null on a plain local Postgres (tests). */
let admin: SupabaseClient | null | undefined;
export function supabaseAdmin(): SupabaseClient | null {
  if (admin !== undefined) return admin;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  admin = url && key && !url.includes('example') && !key.startsWith('<') ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return admin;
}

/** One clock for the whole run so every relative date lines up. */
export const NOW = new Date();

/** SEED_DEMO_DATA=false → only reference data (catalog, packages, schools, 3 demo accounts). */
export const WITH_DEMO_ACTIVITY = (process.env.SEED_DEMO_DATA ?? 'true').toLowerCase() !== 'false';

/** Run async work over a list with limited concurrency (Supabase Auth admin calls). */
export async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

export const log = (msg: string) => console.log(`• ${msg}`);
