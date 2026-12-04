import { SpreadsheetColumn } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { formatIntake } from '../domain/dossier';
import { DossierListItem } from './dossier.ports';

const TRACK = { STUDY_FROM_VN: 'Du học từ VN', MAJOR_IN_KR: 'Lên chuyên ngành tại HQ' } as const;
const LEVEL = { LANGUAGE: 'Học tiếng Hàn', COLLEGE: 'Cao đẳng', BACHELOR: 'Đại học', MASTER: 'Thạc sỹ', DOCTOR: 'Tiến sỹ' } as const;

export const dossierExportColumns = (statusName: Map<string, string>): SpreadsheetColumn<DossierListItem>[] => [
  { header: 'Mã hồ sơ', width: 16, value: (d) => d.code },
  { header: 'Học viên', width: 26, value: (d) => d.fullName },
  { header: 'SĐT', width: 16, value: (d) => d.phone },
  { header: 'Lộ trình', width: 22, value: (d) => TRACK[d.track] },
  { header: 'Bậc học', width: 14, value: (d) => LEVEL[d.studyLevel] },
  { header: 'Trường', width: 28, value: (d) => d.school?.name ?? '' },
  { header: 'Ngành', width: 22, value: (d) => d.major ?? '' },
  { header: 'Kỳ nhập học', width: 12, value: (d) => formatIntake(d.intakeYear, d.intakeMonth) },
  { header: 'Trạng thái', width: 30, value: (d) => (d.withdrawnAt ? 'Đã rút' : (statusName.get(d.statusId) ?? '')) },
  { header: 'Yêu cầu bổ sung', width: 10, value: (d) => (d.needMore ? 'Có' : '') },
  { header: 'Tạm hoãn', width: 10, value: (d) => (d.onHold ? 'Có' : '') },
  { header: 'Đã thanh toán', width: 10, value: (d) => (d.paid ? 'Có' : '') },
  { header: 'Phụ trách', width: 22, value: (d) => d.assignee?.fullName ?? '' },
  { header: 'Đổi trạng thái lần cuối', width: 20, value: (d) => d.statusChangedAt },
  { header: 'Ngày tạo', width: 20, value: (d) => d.createdAt },
];
