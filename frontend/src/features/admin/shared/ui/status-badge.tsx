'use client';
import { useTranslations } from 'next-intl';
import type { ContentStatus, LeadStatus } from '@/shared/constants/enums';

const CONTENT_TONE: Record<ContentStatus, string> = { PUBLISHED: 'b-ok', DRAFT: 'b-warn', ARCHIVED: '' };
const LEAD_TONE: Record<LeadStatus, string> = { NEW: 'b-info', CONTACTED: 'b-warn', CONVERTED: 'b-ok', CLOSED: '' };

export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const t = useTranslations('admin.contentStatus');
  return <span className={`badge ${CONTENT_TONE[status]}`}>{t(status)}</span>;
}

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const t = useTranslations('admin.leadStatus');
  return <span className={`badge ${LEAD_TONE[status]}`}>{t(status)}</span>;
}
