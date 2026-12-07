import { KRW_TO_VND_RATE } from '../constants/limits';

/** Pure money/number helpers. Locale strings come from the caller (next-intl locale). */
/** Rounded to 100,000 ₫ — it is a reference conversion, not a quote (mockup Tuition tooltip). */
export const krwToVnd = (krw: number): number => Math.round((krw * KRW_TO_VND_RATE) / 100_000) * 100_000;

export const formatNumber = (n: number, intlLocale: string): string => new Intl.NumberFormat(intlLocale).format(n);

export const formatKrw = (krw: number, intlLocale: string): string => `${new Intl.NumberFormat(intlLocale).format(krw)} ₩`;

export const formatVnd = (vnd: number, intlLocale: string): string => `${new Intl.NumberFormat(intlLocale).format(vnd)} ₫`;

/** Short VND for filter hints: 91 triệu / 91M. */
export const formatVndShort = (vnd: number, intlLocale: string): string =>
  new Intl.NumberFormat(intlLocale, { notation: 'compact', maximumFractionDigits: 0 }).format(vnd) + ' ₫';

export const initials = (name: string): string =>
  name.trim().split(/\s+/).slice(-2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';

/** Generic words in school names (VI/EN/KO-romanised) that never become part of the logo letters. */
const SCHOOL_GENERIC = /(?<!\p{L})(đại học|trường|học viện|cao đẳng|viện|quốc gia|quốc lập|thành phố|ngoại ngữ|khkt|kỹ thuật|khoa học|công nghệ|nữ|university|college|institute|national|of|the|and|science|technology|women'?s|womans|foreign|studies)(?!\p{L})/giu;
const VOWELS = 'aeiouáàảãạâấầẩẫậăắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ';

/** Initial of the 2nd romanised syllable: Yonsei → s, Hanyang → y, Sejong → j, Kyunghee → h. */
const secondSyllableInitial = (word: string): string => {
  const w = word.toLowerCase();
  let i = 1;
  while (i < w.length && !VOWELS.includes(w[i]!)) i++; // onset (k, ky…)
  while (i < w.length && VOWELS.includes(w[i]!)) i++; // first vowel group
  let run = '';
  while (i < w.length && !VOWELS.includes(w[i]!)) run += w[i++];
  if (!run || i >= w.length) return w[1] ?? '';
  if (run.length === 1) return run;
  return run.startsWith('ng') && run.length > 2 ? run[2]! : run[1]!;
};

/**
 * Logo letters for a school without a logo (mockup: Yonsei → YS, Kyung Hee → KH): drop generic words
 * ("Đại học", "University"…) and tags like "[Mẫu]", then 2 words → first letters, 1 word → first letter + next syllable.
 */
export const schoolInitials = (name: string): string => {
  const words = name.replace(/\[[^\]]*\]/g, ' ').replace(SCHOOL_GENERIC, ' ').split(/[\s\-–]+/).filter((w) => /\p{L}/u.test(w));
  if (!words.length) return initials(name);
  if (words.length >= 2) return (words[0]![0]! + words[1]![0]!).toUpperCase();
  const w = words[0]!;
  return (w[0]! + secondSyllableInitial(w)).toUpperCase();
};

const VN_TZ = 'Asia/Ho_Chi_Minh';
/** 02/12/2026 14:05 in Vietnam time (CMS tables, audit log). */
export const formatDateTime = (iso: string | Date, intlLocale = 'vi-VN'): string =>
  new Intl.DateTimeFormat(intlLocale, { timeZone: VN_TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
export const formatDate = (iso: string | Date, intlLocale = 'vi-VN'): string =>
  new Intl.DateTimeFormat(intlLocale, { timeZone: VN_TZ, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));

/** Signed percent change vs the previous period; null when there is no baseline. */
export const percentChange = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
