import { SpreadsheetColumn } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { LeadListItem } from './lead.ports';

// CMS is Vietnamese-only in v1 → Vietnamese headers/labels.
const TRACK = { STUDY_FROM_VN: 'Du học từ VN', MAJOR_IN_KR: 'Lên chuyên ngành tại HQ' } as const;
const LEVEL = { LANGUAGE: 'Học tiếng Hàn', COLLEGE: 'Cao đẳng', BACHELOR: 'Đại học', MASTER: 'Thạc sỹ', DOCTOR: 'Tiến sỹ' } as const;
const STATUS = { NEW: 'Mới', CONTACTED: 'Đã liên hệ', CONVERTED: 'Đã chốt', CLOSED: 'Đóng' } as const;
const SOURCE = { HOME_HERO: 'Trang chủ', SERVICE_PACKAGE: 'Gói dịch vụ', SCHOOL_DETAIL: 'Chi tiết trường', SCHOOL_COMPARE: 'So sánh trường' } as const;

export const LEAD_EXPORT_COLUMNS: readonly SpreadsheetColumn<LeadListItem>[] = [
  { header: 'Ngày gửi', width: 20, value: (l) => l.createdAt },
  { header: 'Họ và tên', width: 26, value: (l) => l.fullName },
  { header: 'SĐT/Zalo', width: 16, value: (l) => l.phone },
  { header: 'Loại hồ sơ', width: 24, value: (l) => TRACK[l.track] },
  { header: 'Bậc học', width: 16, value: (l) => LEVEL[l.studyLevel] },
  { header: 'Visa', width: 8, value: (l) => (l.visaType === 'D4' ? 'D-4' : 'D-2') },
  { header: 'Nguồn', width: 18, value: (l) => SOURCE[l.source] },
  { header: 'Trạng thái', width: 14, value: (l) => STATUS[l.status] },
  { header: 'Số yêu cầu', width: 12, value: (l) => l.interestCount },
  { header: 'Quan tâm gần nhất', width: 36, value: (l) => l.latestInterest?.schoolName ?? l.latestInterest?.packageName ?? '' },
  { header: 'Lần gửi gần nhất', width: 20, value: (l) => l.lastInterestAt },
];
