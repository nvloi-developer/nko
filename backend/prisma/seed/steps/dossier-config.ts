/**
 * Default configuration of "Hồ sơ du học" (spec v2, approved 05/12/2026): 24 statuses, 15 document types,
 * the requirement matrix and the flag/withdraw email templates. Written only when the table is still empty,
 * so whatever the super admin changed in the CMS is never overwritten by a re-run.
 */
import { DocumentRequirement, DossierPhase, DossierStatusKind, StudyLevel, Track } from '@prisma/client';
import { STORAGE_BUCKET_DOSSIER_FILES } from '../../../src/shared/domain/constants/limits';
import { log, prisma, supabaseAdmin } from '../lib/context';
import { seedUuid } from '../lib/random';

const BODY = (extra = '') =>
  `Chào {ten_hoc_vien},\n\nHồ sơ du học {ma_ho_so} của bạn vừa chuyển sang trạng thái: {trang_thai}.${extra}\n\nNếu cần hỗ trợ, bạn liên hệ tư vấn viên {tu_van_vien} qua số {sdt_tu_van} hoặc Zalo.\n\nTrân trọng,\nNKO – Du học Hàn Quốc`;

type Row = [name: string, phase: DossierPhase, vn: 0 | 1, kr: 0 | 1, call: 0 | 1, email: 0 | 1, kind: DossierStatusKind, extra?: { group?: string; setback?: boolean; paid?: boolean }];
// Order = order of the track lists. Alternatives share a group; the first of a group is the main path.
const STATUSES: Row[] = [
  ['Tạo hồ sơ đăng ký', 'A', 1, 1, 0, 1, 'NORMAL'],
  ['Chờ nộp hồ sơ scan', 'B', 1, 1, 0, 1, 'NORMAL'],
  ['Đang kiểm tra hồ sơ scan', 'B', 1, 1, 0, 0, 'NORMAL'],
  ['Đã nhận hồ sơ scan và đang xử lý', 'B', 1, 1, 0, 1, 'NORMAL'],
  ['Yêu cầu nộp hồ sơ bản gốc', 'C', 1, 1, 1, 1, 'NORMAL'],
  ['Đã nhận hồ sơ bản gốc', 'C', 1, 1, 0, 1, 'NORMAL'],
  ['Đã xác minh hồ sơ bản gốc', 'C', 1, 1, 0, 1, 'NORMAL'],
  ['Đã thanh toán', 'C', 1, 1, 0, 1, 'NORMAL', { paid: true }],
  ['NKO đang xử lý hồ sơ', 'D', 1, 1, 0, 0, 'NORMAL'],
  ['Sẵn sàng nộp hồ sơ', 'D', 1, 1, 0, 0, 'NORMAL'],
  ['Đã nộp hồ sơ cho trường', 'D', 1, 1, 0, 1, 'NORMAL'],
  ['Trường đang xét duyệt', 'D', 1, 1, 0, 1, 'NORMAL'],
  ['Chờ phỏng vấn', 'D', 1, 1, 0, 1, 'NORMAL'],
  ['Đã nhận kết quả xét tuyển', 'E', 1, 1, 0, 0, 'NORMAL'],
  ['Được chấp nhận', 'E', 1, 1, 1, 1, 'NORMAL', { group: 'KET_QUA' }],
  ['Chấp nhận có điều kiện', 'E', 1, 1, 1, 1, 'NORMAL', { group: 'KET_QUA' }],
  ['Bị từ chối', 'E', 1, 1, 1, 1, 'NORMAL', { group: 'KET_QUA', setback: true }],
  ['Nộp hồ sơ visa', 'F', 1, 0, 0, 1, 'NORMAL'],
  ['Có visa', 'F', 1, 0, 1, 1, 'NORMAL', { group: 'VISA' }],
  ['Trượt visa', 'F', 1, 0, 1, 1, 'NORMAL', { group: 'VISA', setback: true }],
  ['Đổi visa', 'F', 0, 1, 0, 1, 'NORMAL'],
  ['Chuẩn bị xuất cảnh', 'F', 1, 0, 0, 1, 'NORMAL'],
  ['Hoàn thành', 'G', 1, 1, 0, 1, 'SUCCESS_END'],
  ['Kết thúc không thành công', 'G', 1, 1, 0, 1, 'FAIL_END'],
];

export const DOC_TYPES: [name: string, guide: string, form?: string][] = [
  ['Hộ chiếu (trang thông tin)', 'Bản scan màu, còn hạn tối thiểu 12 tháng'],
  ['Ảnh thẻ 3x4 nền trắng', 'Chụp trong 6 tháng gần nhất'],
  ['Bằng tốt nghiệp THPT', 'Bản gốc + bản dịch công chứng'],
  ['Học bạ THPT', 'Đủ 3 năm, bản dịch công chứng'],
  ['Bằng đại học', 'Bản gốc + bản dịch công chứng'],
  ['Bảng điểm đại học', 'Có dấu của trường'],
  ['Chứng chỉ TOPIK', 'Nếu có; còn hạn 2 năm'],
  ['Giấy khám sức khoẻ (lao phổi)', 'Tại bệnh viện chỉ định'],
  ['Xác nhận số dư sổ tiết kiệm', 'Tối thiểu 10.000 USD, gửi trước 3 tháng'],
  ['Đơn đăng ký nhập học', 'Điền theo biểu mẫu, ký tay', 'Mau_don_dang_ky_nhap_hoc.pdf'],
  ['Kế hoạch học tập', 'Viết theo biểu mẫu, 1–2 trang', 'Mau_ke_hoach_hoc_tap.pdf'],
  ['Xác nhận việc làm của bố mẹ', 'Có dấu cơ quan', 'Mau_xac_nhan_viec_lam.pdf'],
  ['Lý lịch tư pháp số 2', 'Còn hạn 6 tháng'],
  ['Thẻ cư trú (ARC)', 'Hai mặt'],
  ['Xác nhận hoàn thành khoá tiếng', 'Do trường tiếng tại Hàn cấp', 'Mau_xac_nhan_khoa_tieng.pdf'],
];

// doc number (1-based, as in DOC_TYPES) → r(equired) | o(ptional)
const SETS: Record<string, Record<number, 'r' | 'o'>> = {
  'STUDY_FROM_VN|LANGUAGE': { 1: 'r', 2: 'r', 3: 'r', 4: 'r', 8: 'r', 9: 'r', 10: 'r', 11: 'r', 12: 'o', 13: 'r' },
  'STUDY_FROM_VN|BACHELOR': { 1: 'r', 2: 'r', 3: 'r', 4: 'r', 7: 'o', 8: 'r', 9: 'r', 10: 'r', 11: 'r', 12: 'r', 13: 'r' },
  'STUDY_FROM_VN|MASTER': { 1: 'r', 2: 'r', 5: 'r', 6: 'r', 7: 'r', 8: 'r', 9: 'r', 10: 'r', 11: 'r', 13: 'r' },
  'MAJOR_IN_KR|BACHELOR': { 1: 'r', 2: 'r', 3: 'r', 4: 'o', 7: 'r', 10: 'r', 11: 'r', 14: 'r', 15: 'r' },
  'MAJOR_IN_KR|MASTER': { 1: 'r', 2: 'r', 5: 'r', 6: 'r', 7: 'r', 10: 'r', 11: 'r', 14: 'r' },
};
// levels without their own set reuse the closest one
SETS['STUDY_FROM_VN|COLLEGE'] = SETS['STUDY_FROM_VN|BACHELOR'];
SETS['STUDY_FROM_VN|DOCTOR'] = SETS['STUDY_FROM_VN|MASTER'];
SETS['MAJOR_IN_KR|COLLEGE'] = SETS['MAJOR_IN_KR|BACHELOR'];
SETS['MAJOR_IN_KR|DOCTOR'] = SETS['MAJOR_IN_KR|MASTER'];
SETS['MAJOR_IN_KR|LANGUAGE'] = { 1: 'r', 2: 'r', 14: 'r' };

export const docTypeId = (i: number) => seedUuid('doctype', i);

/** A tiny valid one-page PDF used as the sample form / sample scan in the private bucket. */
export function samplePdf(title: string): Buffer {
  const text = title.replace(/[()\\]/g, '');
  const stream = `BT /F1 18 Tf 72 720 Td (${text}) Tj ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

export const SAMPLE_SCAN_PATH = 'seed/sample-scan.pdf';

/** Private bucket for student documents and blank forms (never public; signed links only). */
export async function seedDossierStorage() {
  const supabase = supabaseAdmin();
  if (!supabase) return log('dossier storage: skipped (no Supabase keys)');
  const options = { public: false, fileSizeLimit: 10 * 1024 * 1024, allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'] };
  const { data } = await supabase.storage.getBucket(STORAGE_BUCKET_DOSSIER_FILES);
  const { error } = data ? await supabase.storage.updateBucket(STORAGE_BUCKET_DOSSIER_FILES, options) : await supabase.storage.createBucket(STORAGE_BUCKET_DOSSIER_FILES, options);
  if (error) throw new Error(`dossier bucket: ${error.message}`);
  const bucket = supabase.storage.from(STORAGE_BUCKET_DOSSIER_FILES);
  await bucket.upload(SAMPLE_SCAN_PATH, samplePdf('NKO - ban scan mau (du lieu demo)'), { contentType: 'application/pdf', upsert: true });
  log(`storage bucket ready: ${STORAGE_BUCKET_DOSSIER_FILES} (private)`);
}

export async function seedDossierConfig() {
  if ((await prisma.dossierStatus.count()) === 0) {
    await prisma.dossierStatus.createMany({
      data: STATUSES.map(([name, phase, vn, kr, call, email, kind, x], i) => ({
        id: seedUuid('status', i + 1), name, phase, sortOrder: (i + 1) * 10, forVn: !!vn, forKr: !!kr, requiresCall: !!call, emailEnabled: !!email, kind,
        emailSubject: `[NKO] Hồ sơ {ma_ho_so}: ${name}`, emailBody: BODY(), branchGroup: x?.group ?? null, isSetback: x?.setback ?? false, marksPaid: x?.paid ?? false,
      })),
    });
    log(`dossier statuses: ${STATUSES.length}`);
  } else log('dossier statuses: kept (already configured)');

  if ((await prisma.documentType.count()) === 0) {
    const supabase = supabaseAdmin();
    for (const [i, [name, guide, form]] of DOC_TYPES.entries()) {
      const id = docTypeId(i + 1);
      let formFilePath: string | null = null;
      if (form && supabase) {
        formFilePath = `forms/${id}/${form}`;
        const { error } = await supabase.storage.from(STORAGE_BUCKET_DOSSIER_FILES).upload(formFilePath, samplePdf(`NKO - ${form}`), { contentType: 'application/pdf', upsert: true });
        if (error) formFilePath = null;
      }
      await prisma.documentType.create({ data: { id, name, guide, sortOrder: i + 1, formFilePath, formFileName: formFilePath ? form : null } });
    }
    const rules: { track: Track; studyLevel: StudyLevel; documentTypeId: string; requirement: DocumentRequirement }[] = [];
    for (const [key, set] of Object.entries(SETS)) {
      const [track, studyLevel] = key.split('|') as [Track, StudyLevel];
      for (const [n, v] of Object.entries(set)) rules.push({ track, studyLevel, documentTypeId: docTypeId(Number(n)), requirement: v === 'r' ? 'REQUIRED' : 'OPTIONAL' });
    }
    await prisma.documentRequirementRule.createMany({ data: rules });
    log(`document types: ${DOC_TYPES.length}, requirement rules: ${rules.length}`);
  } else log('document library: kept (already configured)');

  const templates = [
    { key: 'NEED_MORE', name: 'Yêu cầu bổ sung', enabled: true, subject: '[NKO] Hồ sơ {ma_ho_so}: cần bổ sung giấy tờ', body: 'Chào {ten_hoc_vien},\n\nNKO cần bạn bổ sung một số giấy tờ cho hồ sơ {ma_ho_so}. Bạn đăng nhập nko.vn, vào Tài khoản → Hồ sơ du học để xem giấy tờ cần nộp lại và lời nhắn của NKO.\n\nNếu cần hỗ trợ, bạn liên hệ tư vấn viên {tu_van_vien} qua số {sdt_tu_van} hoặc Zalo.\n\nTrân trọng,\nNKO – Du học Hàn Quốc' },
    { key: 'ON_HOLD', name: 'Tạm hoãn', enabled: false, subject: '[NKO] Hồ sơ {ma_ho_so}: tạm hoãn', body: 'Chào {ten_hoc_vien},\n\nHồ sơ {ma_ho_so} của bạn đang được tạm hoãn theo trao đổi với NKO. Khi bạn sẵn sàng tiếp tục, hãy liên hệ tư vấn viên {tu_van_vien} qua số {sdt_tu_van}.\n\nTrân trọng,\nNKO – Du học Hàn Quốc' },
    { key: 'WITHDRAWN', name: 'Đã rút', enabled: true, subject: '[NKO] Hồ sơ {ma_ho_so}: đã dừng', body: 'Chào {ten_hoc_vien},\n\nTheo yêu cầu của bạn, NKO đã dừng xử lý hồ sơ {ma_ho_so}. Lịch sử và giấy tờ vẫn được lưu; nếu muốn tiếp tục sau này, bạn liên hệ tư vấn viên {tu_van_vien} qua số {sdt_tu_van}.\n\nTrân trọng,\nNKO – Du học Hàn Quốc' },
  ];
  for (const t of templates) await prisma.emailTemplate.upsert({ where: { key: t.key }, create: t, update: {} });
  log('email templates: ready');
}
