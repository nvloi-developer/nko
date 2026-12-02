/** VN / KR phone numbers (same rule as backend leads normalisation). */
export const normalizePhone = (raw: string): string => raw.replace(/[\s.\-()]/g, '');
export const PHONE_PATTERN = /^(0|\+84|\+82)\d{8,10}$/;
export const isValidPhone = (raw: string): boolean => PHONE_PATTERN.test(normalizePhone(raw));
