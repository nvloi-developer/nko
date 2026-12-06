import { Inject, Injectable, Logger } from '@nestjs/common';
import { AnalyticsEventType, Locale } from '../../../shared/domain/constants/enums';
import { DASHBOARD_RANGES, DASHBOARD_TOP_SCHOOLS_LIMIT, DASHBOARD_TREND_DAYS, DashboardRange } from '../../../shared/domain/constants/limits';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { deviceTypeFromUserAgent, sanitizePath, shouldRecordEvent, vnDayStart } from '../domain/analytics';

export const ANALYTICS_STORE = Symbol('ANALYTICS_STORE');

export interface AnalyticsEventRecord {
  type: AnalyticsEventType;
  visitorId: string;
  sessionId: string;
  path: string;
  locale: Locale;
  schoolId: string | null;
  postId: string | null;
  metadata: Record<string, unknown> | null;
  referrerHost: string | null;
  deviceType: string;
}

export interface DashboardSummary {
  sessions: number;
  visitors: number;
  pageViews: number;
  schoolSearches: number;
  schoolViews: number;
  newLeads: number;
  newStudents: number;
}

export interface AnalyticsStore {
  insert(e: AnalyticsEventRecord): Promise<void>;
  summary(from: Date, to: Date): Promise<DashboardSummary>;
  /** Per VN day: sessions + school searches, from `from` (inclusive). */
  trend(from: Date): Promise<{ day: string; sessions: number; searches: number }[]>;
  topSearchedSchools(from: Date, limit: number): Promise<{ schoolId: string; name: string; slug: string; clicks: number }[]>;
}

export interface TrackEventInput {
  type: AnalyticsEventType;
  path: string;
  locale: Locale;
  schoolId?: string;
  postId?: string;
  metadata?: Record<string, unknown>;
  referrer?: string;
  visitorId?: string;
  sessionId?: string;
  userAgent?: string;
}

@Injectable()
export class TrackAnalyticsEventUseCase {
  private readonly logger = new Logger(TrackAnalyticsEventUseCase.name);
  constructor(@Inject(ANALYTICS_STORE) private readonly store: AnalyticsStore) {}

  /** Fire-and-forget: never blocks or fails the response. */
  execute(input: TrackEventInput): void {
    if (!shouldRecordEvent(input.path, input.userAgent, input.visitorId, input.sessionId)) return;
    let referrerHost: string | null = null;
    try {
      referrerHost = input.referrer ? new URL(input.referrer).host.slice(0, 120) : null;
    } catch {
      referrerHost = null;
    }
    const needsSchool = input.type === 'SCHOOL_VIEW' || input.type === 'SCHOOL_SEARCH_CLICK';
    void this.store
      .insert({
        type: input.type,
        visitorId: input.visitorId!,
        sessionId: input.sessionId!,
        path: sanitizePath(input.path),
        locale: input.locale,
        schoolId: needsSchool ? input.schoolId ?? null : null,
        postId: input.type === 'POST_VIEW' ? input.postId ?? null : null,
        metadata: input.type === 'SCHOOL_SEARCH' ? input.metadata ?? null : null,
        referrerHost,
        deviceType: deviceTypeFromUserAgent(input.userAgent ?? ''),
      })
      .catch((e: Error) => this.logger.warn(`analytics insert failed: ${e.message}`));
  }
}

@Injectable()
export class DashboardUseCase {
  constructor(@Inject(ANALYTICS_STORE) private readonly store: AnalyticsStore, @Inject(CLOCK) private readonly clock: Clock) {}

  /** Current range + the same-length window right before it (for "+8% so với kỳ trước"). */
  async summary(range: DashboardRange): Promise<{ current: DashboardSummary; previous: DashboardSummary }> {
    const now = this.clock.now();
    const days = DASHBOARD_RANGES[range];
    const from = vnDayStart(now, days - 1);
    const shift = days * 24 * 60 * 60 * 1000;
    const [current, previous] = await Promise.all([
      this.store.summary(from, now),
      this.store.summary(new Date(from.getTime() - shift), new Date(now.getTime() - shift)),
    ]);
    return { current, previous };
  }

  /** 30 points, zero-filled for empty days. */
  async trend(days = DASHBOARD_TREND_DAYS): Promise<{ day: string; sessions: number; searches: number }[]> {
    const now = this.clock.now();
    const from = vnDayStart(now, days - 1);
    const rows = new Map((await this.store.trend(from)).map((r) => [r.day, r]));
    return Array.from({ length: days }, (_, i) => {
      const day = new Date(from.getTime() + 7 * 3600_000 + i * 86_400_000).toISOString().slice(0, 10);
      return rows.get(day) ?? { day, sessions: 0, searches: 0 };
    });
  }

  topSearchedSchools(days = DASHBOARD_TREND_DAYS, limit = DASHBOARD_TOP_SCHOOLS_LIMIT) {
    return this.store.topSearchedSchools(vnDayStart(this.clock.now(), days - 1), limit);
  }
}
