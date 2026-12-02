export const DASHBOARD_RANGES = ['today', '7d', '30d'] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export interface DashboardCounts {
  sessions: number;
  visitors: number;
  pageViews: number;
  schoolSearches: number;
  schoolViews: number;
  newLeads: number;
  newStudents: number;
}
export interface DashboardSummary { current: DashboardCounts; previous: DashboardCounts }
export interface TrendPoint { day: string; sessions: number; searches: number }
export interface TopSchool { schoolId: string; name: string; slug: string; clicks: number }

/** KPI cards in mockup order; icon keys mapped in the UI. */
export const KPI_KEYS = ['sessions', 'visitors', 'pageViews', 'schoolSearches', 'schoolViews', 'newLeads', 'newStudents'] as const satisfies readonly (keyof DashboardCounts)[];
