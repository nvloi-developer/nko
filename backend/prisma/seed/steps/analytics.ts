/**
 * ~90 days of website traffic for the dashboard: sessions growing over time, weekly rhythm,
 * evening peaks, school searches → clicks → school views. visitor/session ids start with "5eed",
 * so each run replaces exactly its own previous events.
 */
import { AnalyticsEventType, Locale, Prisma } from '@prisma/client';
import { log, NOW, prisma } from '../lib/context';
import { chance, createRng, DAY_MS, int, pick, Rng, sample, seedUuid, SEED_UUID_PREFIX, weighted } from '../lib/random';
import { pickSchool, SchoolRef } from './activity';

const DAYS = Number(process.env.SEED_ANALYTICS_DAYS ?? 90);
const HOUR = 3_600_000;
const TRACK_SLUGS = ['du-hoc-tu-vn', 'len-chuyen-nganh'];
const KEYWORDS = ['seoul', 'yonsei', 'busan', 'kinh doanh', 'it', 'điều dưỡng', 'học bổng', 'ký túc xá', 'daegu', 'hệ tiếng', 'thiết kế', 'top 1', 'khoa học máy tính', 'du lịch', 'làm đẹp', 'sungkyunkwan', 'hanyang', 'kyung hee'];
const REFERRERS: readonly (readonly [string | null, number])[] = [
  ['www.google.com', 38], [null, 24], ['m.facebook.com', 12], ['www.facebook.com', 6], ['zalo.me', 8], ['www.tiktok.com', 6], ['l.instagram.com', 3], ['www.bing.com', 1], ['coccoc.com', 2],
];

/** Hour of day (ICT) people browse: low at night, peak 20:00–22:00. */
const HOUR_WEIGHTS: readonly (readonly [number, number])[] = Array.from({ length: 24 }, (_, h) => [h, h < 6 ? 0.4 : h < 9 ? 2 : h < 12 ? 4 : h < 14 ? 5 : h < 18 ? 4 : h < 20 ? 5 : h < 23 ? 8 : 3] as const);

interface Ctx { r: Rng; schools: SchoolRef[]; regionIds: string[]; majorIds: string[] }

function searchMetadata(c: Ctx): Record<string, unknown> {
  const { r } = c;
  const m: Record<string, unknown> = {
    keyword: chance(r, 0.35) ? pick(r, KEYWORDS) : '',
    regionIds: chance(r, 0.45) ? sample(r, c.regionIds, int(r, 1, 2)) : [],
    programTypes: chance(r, 0.3) ? [pick(r, ['LANGUAGE', 'MAJOR'])] : [],
    topTiers: chance(r, 0.25) ? sample(r, ['TOP1', 'TOP2', 'TOP3'], int(r, 1, 2)) : [],
    levels: chance(r, 0.3) ? [pick(r, ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'POSTGRADUATE'])] : [],
    majorIds: chance(r, 0.3) ? sample(r, c.majorIds, int(r, 1, 2)) : [],
    tuitionRanges: chance(r, 0.2) ? [pick(r, ['UNDER_5M', 'FROM_5M_TO_7M', 'FROM_7M_TO_9M', 'OVER_9M'])] : [],
    topikLevels: chance(r, 0.15) ? [int(r, 0, 4)] : [],
    sort: pick(r, ['RELEVANCE', 'RELEVANCE', 'RELEVANCE', 'TOP_TIER', 'TUITION_ASC', 'NAME_ASC']),
  };
  m.resultCount = int(r, 0, Math.max(3, Math.round(c.schools.length * (m.keyword || (m.regionIds as string[]).length ? 0.2 : 0.6))));
  return m;
}

export async function seedAnalytics(schools: SchoolRef[]) {
  await prisma.$executeRawUnsafe(`DELETE FROM analytics_events WHERE visitor_id::text LIKE '${SEED_UUID_PREFIX}%'`);
  if (!schools.length) return;
  const r = createRng(41);
  const ctx: Ctx = {
    r, schools,
    regionIds: (await prisma.region.findMany({ where: { isActive: true }, select: { id: true } })).map((x) => x.id),
    majorIds: (await prisma.major.findMany({ where: { isActive: true }, select: { id: true } })).map((x) => x.id),
  };
  const visitors: { id: string; locale: Locale; device: string }[] = [];
  const rows: Prisma.AnalyticsEventCreateManyInput[] = [];
  const todayStart = Date.UTC(NOW.getUTCFullYear(), NOW.getUTCMonth(), NOW.getUTCDate()) - 7 * HOUR; // 00:00 ICT

  let sessionNo = 0;
  for (let d = DAYS - 1; d >= 0; d--) {
    const dayStart = todayStart - d * DAY_MS;
    const growth = 70 + (170 * (DAYS - 1 - d)) / Math.max(1, DAYS - 1);
    const weekday = new Date(dayStart + 7 * HOUR).getUTCDay();
    const weekly = weekday === 0 ? 1.15 : weekday === 6 ? 0.9 : 1;
    const campaign = d % 23 === 4 ? 1.6 : 1; // occasional Facebook campaign spike
    const sessions = Math.round(growth * weekly * campaign * (0.85 + r() * 0.3));

    for (let s = 0; s < sessions; s++) {
      const start = dayStart + weighted(r, HOUR_WEIGHTS) * HOUR + r() * HOUR;
      if (start > NOW.getTime()) continue;
      const returning = visitors.length > 50 && chance(r, 0.32);
      const v = returning ? pick(r, visitors) : {
        id: seedUuid('visitor', visitors.length),
        locale: weighted<Locale>(r, [['vi', 88], ['en', 8], ['ko', 4]]),
        device: weighted(r, [['mobile', 68], ['desktop', 27], ['tablet', 5]] as const),
      };
      if (!returning) visitors.push(v);
      const sessionId = seedUuid('session', sessionNo++);
      const prefix = v.locale === 'vi' ? '' : `/${v.locale}`;
      const referrerHost = weighted(r, REFERRERS);
      let t = start;
      let first = true;
      const push = (type: AnalyticsEventType, path: string, extra: Partial<Prisma.AnalyticsEventCreateManyInput> = {}) => {
        if (t > NOW.getTime()) return;
        rows.push({ type, visitorId: v.id, sessionId, path: prefix + path || '/', locale: v.locale, referrerHost: first ? referrerHost : null, deviceType: v.device, createdAt: new Date(t), schoolId: null, metadata: Prisma.DbNull, ...extra });
        first = false;
        t += int(r, 8, 140) * 1000;
      };
      const viewSchool = (sch: SchoolRef) => {
        push('PAGE_VIEW', `/truong-nganh/${sch.slug}`);
        push('SCHOOL_VIEW', `/truong-nganh/${sch.slug}`, { schoolId: sch.id });
      };

      // Landing page.
      const landing = weighted(r, [['home', 45], ['school', 25], ['finder', 18], ['package', 12]] as const);
      if (landing === 'home') push('PAGE_VIEW', '/');
      else if (landing === 'school') viewSchool(pickSchool(r, schools));
      else if (landing === 'finder') push('PAGE_VIEW', '/truong-nganh');
      else push('PAGE_VIEW', `/goi-dich-vu/${pick(r, TRACK_SLUGS)}`);

      // Then a few more steps.
      const steps = Math.floor(-Math.log(1 - r()) * 2.2);
      for (let k = 0; k < steps; k++) {
        const next = weighted(r, [['search', 35], ['school', 20], ['package', 12], ['compare', 7], ['favorites', 5], ['home', 8], ['login', 5], ['account', 3], ['finder', 5]] as const);
        if (next === 'search') {
          push('PAGE_VIEW', '/truong-nganh');
          const searches = int(r, 1, 3);
          for (let q = 0; q < searches; q++) {
            push('SCHOOL_SEARCH', '/truong-nganh', { metadata: searchMetadata(ctx) as Prisma.InputJsonValue });
            if (chance(r, 0.55)) {
              const sch = pickSchool(r, schools);
              push('SCHOOL_SEARCH_CLICK', '/truong-nganh', { schoolId: sch.id });
              viewSchool(sch);
            }
          }
        } else if (next === 'school') viewSchool(pickSchool(r, schools));
        else if (next === 'package') push('PAGE_VIEW', `/goi-dich-vu/${pick(r, TRACK_SLUGS)}`);
        else if (next === 'compare') push('PAGE_VIEW', '/so-sanh-truong');
        else if (next === 'favorites') push('PAGE_VIEW', '/truong-yeu-thich');
        else if (next === 'login') push('PAGE_VIEW', chance(r, 0.6) ? '/dang-nhap' : '/dang-ky');
        else if (next === 'account') push('PAGE_VIEW', '/tai-khoan');
        else if (next === 'finder') push('PAGE_VIEW', '/truong-nganh');
        else push('PAGE_VIEW', '/');
      }
    }
  }

  for (let k = 0; k < rows.length; k += 5000) {
    await prisma.analyticsEvent.createMany({ data: rows.slice(k, k + 5000) });
    if ((k / 5000) % 4 === 3) log(`analytics: ${Math.min(k + 5000, rows.length)}/${rows.length}`);
  }
  log(`analytics: ${rows.length} events, ${sessionNo} sessions, ${visitors.length} visitors over ${DAYS} days`);
}
