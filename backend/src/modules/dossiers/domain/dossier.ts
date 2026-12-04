import { DOSSIER_CODE_PREFIX } from '../../../shared/domain/constants/limits';
import { IntakeMonth } from '../../../shared/domain/constants/enums';

/** HS-2026-0142 */
export const formatDossierCode = (year: number, n: number) => `${DOSSIER_CODE_PREFIX}-${year}-${String(n).padStart(4, '0')}`;

const MONTH_NUM: Record<IntakeMonth, string> = { MARCH: '03', JUNE: '06', SEPTEMBER: '09', DECEMBER: '12' };
export const formatIntake = (year: number | null, month: IntakeMonth | null) => (year && month ? `${MONTH_NUM[month]}/${year}` : year ? String(year) : '');

/** Template variables available in every dossier email. */
export const EMAIL_VARIABLES = ['ten_hoc_vien', 'ma_ho_so', 'trang_thai', 'tu_van_vien', 'sdt_tu_van', 'truong', 'ky_nhap_hoc'] as const;
export type EmailVariable = (typeof EMAIL_VARIABLES)[number];

/** Replaces {ten_hoc_vien}…; unknown braces stay as typed. */
export function renderTemplate(text: string, vars: Partial<Record<EmailVariable, string>>): string {
  return text.replace(/\{([a-z_]+)\}/g, (m, k: string) => ((EMAIL_VARIABLES as readonly string[]).includes(k) ? (vars[k as EmailVariable] ?? '') : m));
}

export const isClosed = (d: { closedAt: Date | null }) => d.closedAt !== null;
