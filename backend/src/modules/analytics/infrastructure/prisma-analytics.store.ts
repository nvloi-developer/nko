import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ANALYTICS_TIMEZONE } from '../../../shared/domain/constants/limits';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { AnalyticsEventRecord, AnalyticsStore, DashboardSummary } from '../application/analytics.use-cases';

@Injectable()
export class PrismaAnalyticsStore implements AnalyticsStore {
  constructor(private readonly prisma: PrismaService) {}

  async insert(e: AnalyticsEventRecord): Promise<void> {
    await this.prisma.analyticsEvent.create({
      data: { ...e, metadata: e.metadata ? (e.metadata as Prisma.InputJsonValue) : Prisma.DbNull },
    });
  }

  async summary(from: Date, to: Date): Promise<DashboardSummary> {
    const [ev] = await this.prisma.$queryRaw<
      { sessions: bigint; visitors: bigint; page_views: bigint; searches: bigint; views: bigint }[]
    >`SELECT count(DISTINCT session_id) AS sessions, count(DISTINCT visitor_id) AS visitors,
        count(*) FILTER (WHERE type = 'PAGE_VIEW') AS page_views,
        count(*) FILTER (WHERE type = 'SCHOOL_SEARCH') AS searches,
        count(*) FILTER (WHERE type = 'SCHOOL_VIEW') AS views
      FROM analytics_events WHERE created_at >= ${from} AND created_at < ${to}`;
    const [newLeads, newStudents] = await Promise.all([
      this.prisma.lead.count({ where: { createdAt: { gte: from, lt: to } } }),
      this.prisma.profile.count({ where: { role: 'student', createdAt: { gte: from, lt: to } } }),
    ]);
    return {
      sessions: Number(ev?.sessions ?? 0), visitors: Number(ev?.visitors ?? 0), pageViews: Number(ev?.page_views ?? 0),
      schoolSearches: Number(ev?.searches ?? 0), schoolViews: Number(ev?.views ?? 0), newLeads, newStudents,
    };
  }

  async trend(from: Date) {
    const rows = await this.prisma.$queryRaw<{ day: string; sessions: bigint; searches: bigint }[]>`
      SELECT to_char((created_at AT TIME ZONE ${ANALYTICS_TIMEZONE})::date, 'YYYY-MM-DD') AS day,
        count(DISTINCT session_id) AS sessions,
        count(*) FILTER (WHERE type = 'SCHOOL_SEARCH') AS searches
      FROM analytics_events WHERE created_at >= ${from}
      GROUP BY 1 ORDER BY 1`;
    return rows.map((r) => ({ day: r.day, sessions: Number(r.sessions), searches: Number(r.searches) }));
  }

  async topSearchedSchools(from: Date, limit: number) {
    const rows = await this.prisma.$queryRaw<{ school_id: string; slug: string; name: string | null; clicks: bigint }[]>`
      SELECT e.school_id::text AS school_id, s.slug, t.name, count(*) AS clicks
      FROM analytics_events e
      JOIN schools s ON s.id = e.school_id
      LEFT JOIN school_translations t ON t.school_id = s.id AND t.locale = 'vi'
      WHERE e.type = 'SCHOOL_SEARCH_CLICK' AND e.created_at >= ${from}
      GROUP BY 1, 2, 3 ORDER BY clicks DESC, t.name ASC LIMIT ${limit}`;
    return rows.map((r) => ({ schoolId: r.school_id, slug: r.slug, name: r.name ?? r.slug, clicks: Number(r.clicks) }));
  }
}
