import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { serverEnv } from '@/shared/config/server-env';
import { isCacheTag } from '@/shared/constants/cache-tags';

const sameSecret = (given: string | null) => {
  if (!given) return false;
  const a = Buffer.from(given), b = Buffer.from(serverEnv.REVALIDATE_SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
};

/** Backend → after CMS writes: POST { tags: CacheTag[] } with x-revalidate-secret. Unknown tags are ignored. */
export async function POST(req: NextRequest) {
  if (!sameSecret(req.headers.get('x-revalidate-secret'))) return NextResponse.json({ error: { code: 'UNAUTHENTICATED', message: 'Bad secret' } }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags) ? body.tags.filter(isCacheTag) : [];
  tags.forEach((t) => revalidateTag(t));
  return NextResponse.json({ data: { revalidated: tags } });
}
