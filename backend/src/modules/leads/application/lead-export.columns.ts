import { SpreadsheetColumn } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { LeadListItem } from './lead.ports';

// CMS is Vietnamese-only in v1 → Vietnamese headers/labels.
const TRACK = { STUDY_FROM_VN: 'Du học từ VN', MAJOR_IN_KR: 'Lên chuyên ngành tại HQ' } as const;
const LEVEL = { LANGUAGE: 'Học tiếng Hàn', COLLEGE: 'Cao đẳng', BACHELOR: 'Đại học', MASTER: 'Thạc sỹ', DOCTOR: 'Tiến sỹ' } as const;
const STATUS = { NEW: 'Mới', CONTACTING: 'Đang liên hệ', CONSULTED: 'Đã tư vấn', CONSIDERING: 'Đang cân nhắc', NURTURE: 'Chăm sóc dài hạn', LOST: 'Không thành', CONVERTED: 'Đã tạo hồ sơ' } as const;
const SOURCE = {
  HOME_HERO: 'Website · Trang chủ', SERVICE_PACKAGE: 'Website · Gói dịch vụ', SCHOOL_DETAIL: 'Website · Chi tiết trường', SCHOOL_COMPARE: 'Website · So sánh trường', BLOG_POST: 'Website · Cẩm nang',
  HOTLINE: 'Hotline', WALK_IN: 'Đến văn phòng', REFERRAL: 'Người quen giới thiệu', FACEBOOK: 'Facebook', ZALO: 'Zalo', OTHER: 'Khác',
} as const;

export const LEAD_EXPORT_COLUMNS: readonly SpreadsheetColumn<LeadListItem>[] = [
  { header: 'Ngày gửi', width: 20, value: (l) => l.createdAt },
  { header: 'Họ và tên', width: 26, value: (l) => l.fullName },
  { header: 'SĐT/Zalo', width: 16, value: (l) => l.phone },
  { header: 'Loại hồ sơ', width: 24, value: (l) => TRACK[l.track] },
  { header: 'Bậc học', width: 16, value: (l) => LEVEL[l.studyLevel] },
  { header: 'Visa', width: 8, value: (l) => (l.visaType === 'D4' ? 'D-4' : 'D-2') },
  { header: 'Nguồn', width: 18, value: (l) => SOURCE[l.source] },
  { header: 'Email', width: 26, value: (l) => l.email ?? '' },
  { header: 'Trạng thái', width: 16, value: (l) => STATUS[l.status] },
  { header: 'Lý do không thành', width: 22, value: (l) => l.lostReason ?? '' },
  { header: 'Phụ trách', width: 22, value: (l) => l.assignee?.fullName ?? '' },
  { header: 'Liên hệ tiếp', width: 14, value: (l) => l.nextContactAt ?? '' },
  { header: 'Số yêu cầu', width: 12, value: (l) => l.interestCount },
  { header: 'Quan tâm gần nhất', width: 36, value: (l) => l.latestInterest?.schoolName ?? l.latestInterest?.packageName ?? '' },
  { header: 'Lần gửi gần nhất', width: 20, value: (l) => l.lastInterestAt },
];
