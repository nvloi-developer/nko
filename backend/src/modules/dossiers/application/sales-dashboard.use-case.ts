import { Inject, Injectable } from '@nestjs/common';
import { Actor } from '../../../shared/domain/actor';
import { assertSuperAdmin } from '../../../shared/domain/assignment-scope';
import { vnToday } from '../../../shared/domain/vn-date';
import { CLOCK, Clock } from '../../../shared/application/ports/clock.port';
import { SALES_DASHBOARD_QUERY, SalesDashboardQuery } from './config.ports';

export const SALES_RANGES = ['30d', 'month', 'quarter'] as const;
export type SalesRange = (typeof SALES_RANGES)[number];

/** Start of the range: last 30 days, this month or this quarter (VN calendar). */
export function rangeStart(range: SalesRange, now: Date): Date {
  const today = vnToday(now);
  const vnMidnight = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d) - 7 * 3600_000);
  if (range === 'month') return vnMidnight(today.getUTCFullYear(), today.getUTCMonth(), 1);
  if (range === 'quarter') return vnMidnight(today.getUTCFullYear(), Math.floor(today.getUTCMonth() / 3) * 3, 1);
  return new Date(now.getTime() - 30 * 86400_000);
}

/** Super admin dashboard for leads & dossiers. Read-only aggregates. */
@Injectable()
export class SalesDashboardUseCase {
  constructor(
    @Inject(SALES_DASHBOARD_QUERY) private readonly query: SalesDashboardQuery,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async get(range: SalesRange, actor: Actor) {
    assertSuperAdmin(actor);
    const now = this.clock.now();
    return { range, ...(await this.query.get(rangeStart(range, now), now)) };
  }
}
