/**
 * Turns a UniversitySeed into a full school (programs, scholarships, VI/KO/EN content) with
 * believable SAMPLE numbers. Deterministic: the RNG is seeded from the slug.
 */
import type { L3, Lang, SeedProgram, SeedSchool, SeedSchoolLocale } from '../lib/context';
import { chance, createRng, int, pick, Rng, roundTo, sample } from '../lib/random';
import type { UniversitySeed } from './universities';

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

const TECHNICAL = new Set(['CS', 'EE', 'AI', 'MECH', 'CHEM', 'CIVIL', 'ARCH', 'BIO', 'GAME', 'AUTO']);
const ARTS = new Set(['DESIGN', 'PERF', 'FILM']);
const ENGLISH_FRIENDLY = new Set(['INTL', 'BIZ', 'CS', 'AI', 'ECON', 'LOG']);
const UNIV_POOL = ['CS', 'BIZ', 'KOR', 'MEDIA', 'MECH', 'HOSP', 'DESIGN', 'ECON', 'NURS', 'INTL', 'EE', 'AI', 'CHEM', 'CIVIL', 'ARCH', 'LOG', 'ACC', 'MKT', 'LAW', 'EDU', 'FOOD', 'BIO', 'GAME'];
const COLLEGE_POOL = ['BEAUTY', 'HOSP', 'AUTO', 'MECH', 'NURS', 'DESIGN', 'FOOD', 'MEDIA', 'CS', 'LOG'];
const ALL_INTAKES = ['MARCH', 'JUNE', 'SEPTEMBER', 'DECEMBER'];
const TWO_INTAKES = ['MARCH', 'SEPTEMBER'];

function tuitionBase(s: UniversitySeed, r: Rng): number {
  if (s.kind === 'COLLEGE') return int(r, 2_800_000, 3_500_000);
  if (s.kind === 'TECH') return int(r, 3_300_000, 4_100_000);
  const byOwn = { NATIONAL: [2_100_000, 2_900_000], PUBLIC: [2_400_000, 3_100_000], PRIVATE: [3_500_000, 4_700_000] }[s.own];
  const seoulBump = s.region === 'SEOUL' ? 1.08 : 1;
  return int(r, byOwn[0], byOwn[1]) * seoulBump;
}

const majorFactor = (m: string) => (ARTS.has(m) ? 1.25 : TECHNICAL.has(m) ? 1.15 : m === 'NURS' ? 1.1 : 1);

function bachelorTopik(s: UniversitySeed, r: Rng): number {
  if (s.tier === 'TOP1') return 4;
  if (s.tier === 'TOP2') return pick(r, [3, 4, 4]);
  if (s.tier === 'TOP3') return 3;
  return pick(r, [2, 3, 3]);
}

function programs(s: UniversitySeed, r: Rng, activeMajors: Set<string>): SeedProgram[] {
  const out: SeedProgram[] = [];
  const base = tuitionBase(s, r);
  const strong = s.strong.filter((m) => activeMajors.has(m) || m === 'AGRI');
  const fee = (m: string, k = 1) => roundTo(base * majorFactor(m) * k, 10_000);
  const maybeYearly = (p: SeedProgram): SeedProgram => (p.period === 'PER_SEMESTER' && chance(r, 0.08) ? { ...p, period: 'PER_YEAR', fee: p.fee * 2 } : p);

  if (s.kind !== 'TECH') {
    const lang = s.kind === 'COLLEGE' ? int(r, 1_050_000, 1_300_000)
      : s.region === 'SEOUL' ? (s.tier === 'TOP1' ? int(r, 1_750_000, 1_950_000) : int(r, 1_450_000, 1_750_000))
      : int(r, 1_100_000, 1_450_000);
    out.push({ level: 'LANGUAGE', major: null, fee: roundTo(lang, 10_000), period: 'PER_TERM', topik: 0, months: 12, intakes: ALL_INTAKES, lang: 'KOREAN' });
  }

  if (s.kind === 'COLLEGE') {
    const majors = [...new Set([...strong, ...sample(r, COLLEGE_POOL.filter((m) => !strong.includes(m)), int(r, 1, 2))])];
    for (const m of majors) {
      out.push(maybeYearly({ level: 'COLLEGE', major: m, fee: fee(m), period: 'PER_SEMESTER', topik: pick(r, [2, 2, 3]), months: m === 'NURS' ? 36 : 24, intakes: TWO_INTAKES, lang: 'KOREAN' }));
    }
    return out;
  }

  const english = s.kind === 'TECH';
  const extra = english ? [] : sample(r, UNIV_POOL.filter((m) => !strong.includes(m) && activeMajors.has(m)), int(r, 2, 4));
  for (const m of [...strong, ...extra]) {
    const en = english || (ENGLISH_FRIENDLY.has(m) && (s.tier === 'TOP1' || s.tier === 'TOP2') && chance(r, 0.35));
    out.push(maybeYearly({
      level: 'BACHELOR', major: m, fee: fee(m), period: 'PER_SEMESTER', topik: en ? 0 : bachelorTopik(s, r), months: 48, intakes: TWO_INTAKES,
      lang: en ? 'ENGLISH' : chance(r, 0.1) ? 'KOREAN_ENGLISH' : 'KOREAN',
    }));
  }
  if (s.tier || english) {
    for (const m of sample(r, strong, english ? 3 : int(r, 1, 2))) {
      out.push({ level: 'MASTER', major: m, fee: fee(m, 1.25), period: 'PER_SEMESTER', topik: english ? 0 : pick(r, [0, 4, 4]), months: 24, intakes: TWO_INTAKES, lang: english ? 'ENGLISH' : 'KOREAN_ENGLISH' });
    }
  }
  if (s.tier === 'TOP1' || s.tier === 'TOP2' || english) {
    for (const m of sample(r, strong, english ? 2 : 1)) {
      out.push({ level: 'DOCTOR', major: m, fee: fee(m, 1.35), period: 'PER_SEMESTER', topik: english ? 0 : pick(r, [0, 4, 5]), months: 36, intakes: TWO_INTAKES, lang: english ? 'ENGLISH' : 'KOREAN_ENGLISH' });
    }
  }
  return out;
}

const SCHOLARSHIPS: { key: string; pct: [number, number]; n: L3; c: L3 }[] = [
  { key: 'TOPIK', pct: [30, 50], n: { vi: 'Học bổng TOPIK', ko: 'TOPIK 장학금', en: 'TOPIK Scholarship' }, c: { vi: 'Có TOPIK 4 trở lên khi nhập học', ko: '입학 시 TOPIK 4급 이상', en: 'TOPIK level 4+ at admission' } },
  { key: 'GPA', pct: [30, 100], n: { vi: 'Học bổng thành tích', ko: '성적 우수 장학금', en: 'Merit Scholarship' }, c: { vi: 'GPA kỳ trước ≥ 3.5/4.5', ko: '직전 학기 GPA 3.5/4.5 이상', en: 'Previous term GPA ≥ 3.5/4.5' } },
  { key: 'NEW', pct: [20, 50], n: { vi: 'Học bổng tân sinh viên', ko: '신입생 장학금', en: 'Freshman Scholarship' }, c: { vi: 'Áp dụng học kỳ đầu cho SV quốc tế', ko: '외국인 신입생 첫 학기 적용', en: 'First term for international freshmen' } },
  { key: 'LANG', pct: [20, 30], n: { vi: 'Học bổng chuyển tiếp hệ tiếng', ko: '어학당 연계 장학금', en: 'Language-to-Degree Scholarship' }, c: { vi: 'Hoàn thành ≥ 2 kỳ tiếng Hàn tại trường', ko: '본교 어학당 2학기 이상 수료', en: 'Completed 2+ Korean terms at the school' } },
  { key: 'ENG', pct: [30, 40], n: { vi: 'Học bổng chương trình tiếng Anh', ko: '영어트랙 장학금', en: 'English Track Scholarship' }, c: { vi: 'IELTS 6.0 trở lên, ngành dạy bằng tiếng Anh', ko: 'IELTS 6.0 이상, 영어 강의 전공', en: 'IELTS 6.0+, English-taught majors' } },
  { key: 'DORM', pct: [10, 20], n: { vi: 'Hỗ trợ ký túc xá', ko: '기숙사 지원 장학금', en: 'Dormitory Support' }, c: { vi: 'Ở KTX trường trong năm đầu', ko: '1학년 기숙사 입사자', en: 'Living in the school dorm during year 1' } },
  { key: 'TOP', pct: [50, 100], n: { vi: 'Học bổng toàn phần xuất sắc', ko: '최우수 전액 장학금', en: 'Full Excellence Scholarship' }, c: { vi: 'Đứng đầu khoa, TOPIK 5 trở lên', ko: '학과 수석, TOPIK 5급 이상', en: 'Top of department, TOPIK 5+' } },
];

function scholarships(s: UniversitySeed, r: Rng, hasEnglish: boolean): SeedSchool['scholarships'] {
  const pool = SCHOLARSHIPS.filter((x) => (x.key !== 'ENG' || hasEnglish) && (x.key !== 'LANG' || s.kind !== 'TECH') && (x.key !== 'TOP' || s.tier));
  const k = s.kind === 'COLLEGE' ? int(r, 1, 2) : int(r, 2, 4);
  return sample(r, pool, k).map((x) => ({ key: x.key, pct: roundTo(int(r, x.pct[0], x.pct[1]), 5), n: x.n, c: x.c }));
}

const OWN: Record<string, L3> = {
  NATIONAL: { vi: 'quốc lập', ko: '국립', en: 'national' },
  PUBLIC: { vi: 'công lập', ko: '공립', en: 'public' },
  PRIVATE: { vi: 'tư thục', ko: '사립', en: 'private' },
};
const KIND: Record<UniversitySeed['kind'], L3> = {
  UNIV: { vi: 'trường đại học', ko: '대학교', en: 'university' },
  COLLEGE: { vi: 'trường cao đẳng', ko: '전문대학', en: 'college' },
  TECH: { vi: 'viện khoa học công nghệ', ko: '과학기술원', en: 'science and technology institute' },
};
const fmt = (n: number, l: Lang) => n.toLocaleString(l === 'vi' ? 'vi-VN' : l === 'ko' ? 'ko-KR' : 'en-US');

function overview(s: UniversitySeed, l: Lang, majorName: (c: string) => string): string {
  const own = OWN[s.own][l];
  const kind = KIND[s.kind][l];
  const strong = s.strong.slice(0, 2).map(majorName).join(l === 'ko' ? ', ' : l === 'vi' ? ' và ' : ' and ');
  if (l === 'vi') {
    return `${s.vi} (${s.ko}) là ${kind} ${own} thành lập năm ${s.founded}, toạ lạc tại ${s.city}. Trường có khoảng ${fmt(s.students, l)} sinh viên, trong đó ${fmt(s.intl, l)} sinh viên quốc tế.\n\n`
      + `Trường nổi bật với các ngành ${strong}. ${s.kind === 'TECH' ? 'Chương trình giảng dạy bằng tiếng Anh, phù hợp với bạn đã có IELTS và nền tảng toán – khoa học tốt.' : 'Sinh viên Việt Nam thường bắt đầu từ hệ tiếng Hàn rồi chuyển tiếp lên chuyên ngành ngay tại trường.'}`;
  }
  if (l === 'ko') {
    return `${s.ko}는 ${s.founded}년에 설립된 ${own} ${kind}로 ${s.city}에 위치해 있습니다. 재학생 약 ${fmt(s.students, l)}명, 유학생 ${fmt(s.intl, l)}명이 함께 공부합니다.\n\n`
      + `${strong} 분야가 특히 강합니다. ${s.kind === 'TECH' ? '전 과정이 영어로 진행되어 IELTS와 수학·과학 기초를 갖춘 학생에게 적합합니다.' : '베트남 학생들은 보통 어학연수로 시작해 같은 학교의 학위과정으로 진학합니다.'}`;
  }
  return `${s.en} (${s.ko}) is a ${own} ${kind} founded in ${s.founded}, located in ${s.city}. It has around ${fmt(s.students, l)} students, including ${fmt(s.intl, l)} international students.\n\n`
    + `It is best known for ${strong}. ${s.kind === 'TECH' ? 'Programs are taught in English — a good fit if you already have IELTS and strong maths and science.' : 'Vietnamese students usually start with the Korean language program and move on to a degree at the same school.'}`;
}

function highlights(s: UniversitySeed, l: Lang, majorName: (c: string) => string, r: Rng): string[] {
  const H: L3[] = [];
  if (s.tier === 'TOP1') H.push({ vi: 'Top đầu Hàn Quốc', ko: '국내 최상위권', en: 'Top-ranked in Korea' });
  if (s.kind === 'TECH') H.push({ vi: 'Dạy hoàn toàn bằng tiếng Anh', ko: '전 과정 영어 강의', en: 'Fully English-taught' });
  if (s.kind === 'COLLEGE') H.push({ vi: 'Học thực hành, ra trường sớm', ko: '실무 중심 단기 학위', en: 'Career-focused short degree' });
  const m = majorName(s.strong[0]);
  H.push({ vi: `Mạnh về ${m}`, ko: `${m} 강세`, en: `Strong in ${m}` });
  if (s.region === 'SEOUL') H.push({ vi: 'Ngay tại Seoul', ko: '서울 소재', en: 'Located in Seoul' });
  if (s.intl / s.students > 0.13) H.push({ vi: 'Đông SV quốc tế', ko: '유학생 다수', en: 'Large international community' });
  if (s.own === 'NATIONAL') H.push({ vi: 'Học phí trường quốc lập', ko: '국립대 학비', en: 'National-university tuition' });
  if (s.region !== 'SEOUL') H.push({ vi: 'Chi phí sinh hoạt thấp', ko: '생활비 부담 적음', en: 'Lower living costs' });
  H.push({ vi: 'Hỗ trợ việc làm thêm', ko: '아르바이트 지원', en: 'Part-time job support' });
  const picked = H.slice(0, 2).concat(sample(r, H.slice(2), 1));
  return picked.slice(0, 3).map((h) => h[l]);
}

const ADMISSION: Record<string, L3[]> = {
  LANGUAGE: [
    { vi: 'Tốt nghiệp THPT (GPA ≥ 6.0)', ko: '고등학교 졸업 (GPA 6.0 이상)', en: 'High school diploma (GPA ≥ 6.0)' },
    { vi: 'Hộ chiếu còn hạn ≥ 6 tháng', ko: '유효기간 6개월 이상 여권', en: 'Passport valid ≥ 6 months' },
    { vi: 'Chứng minh tài chính ≥ 10.000 USD', ko: '재정 증명 10,000 USD 이상', en: 'Proof of funds ≥ 10,000 USD' },
  ],
  COLLEGE: [
    { vi: 'Tốt nghiệp THPT, GPA ≥ 6.0', ko: '고등학교 졸업, GPA 6.0 이상', en: 'High school diploma, GPA ≥ 6.0' },
    { vi: 'TOPIK 2 trở lên (hoặc hoàn thành 1 năm tiếng)', ko: 'TOPIK 2급 이상 (또는 어학연수 1년 수료)', en: 'TOPIK 2+ (or 1 year of Korean study)' },
    { vi: 'Chứng minh tài chính ≥ 16.000 USD', ko: '재정 증명 16,000 USD 이상', en: 'Proof of funds ≥ 16,000 USD' },
  ],
  BACHELOR: [
    { vi: 'Tốt nghiệp THPT, GPA ≥ 7.0', ko: '고등학교 졸업, GPA 7.0 이상', en: 'High school diploma, GPA ≥ 7.0' },
    { vi: 'TOPIK 3 trở lên (hoặc IELTS 5.5 cho ngành tiếng Anh)', ko: 'TOPIK 3급 이상 (영어 트랙은 IELTS 5.5)', en: 'TOPIK 3+ (or IELTS 5.5 for English-taught majors)' },
    { vi: 'Chứng minh tài chính ≥ 20.000 USD', ko: '재정 증명 20,000 USD 이상', en: 'Proof of funds ≥ 20,000 USD' },
  ],
  POSTGRAD: [
    { vi: 'Bằng cử nhân/thạc sỹ, GPA ≥ 2.8/4.0', ko: '학사/석사 학위, GPA 2.8/4.0 이상', en: "Bachelor's/master's degree, GPA ≥ 2.8/4.0" },
    { vi: 'TOPIK 4 trở lên hoặc IELTS 6.0', ko: 'TOPIK 4급 이상 또는 IELTS 6.0', en: 'TOPIK 4+ or IELTS 6.0' },
    { vi: 'Kế hoạch học tập & 2 thư giới thiệu', ko: '학업계획서 및 추천서 2부', en: 'Study plan & 2 recommendation letters' },
  ],
};

function dormText(s: UniversitySeed, l: Lang, fee: [number, number] | null): string {
  if (!fee) {
    return { vi: 'Trường chưa có KTX cho SV quốc tế; trung tâm hỗ trợ tìm phòng trọ (one-room) gần trường, khoảng 400.000 – 600.000 ₩/tháng.', ko: '외국인 기숙사는 없으며, 국제처에서 학교 근처 원룸 구하기를 지원합니다 (월 40만–60만 원).', en: 'No dorm for international students yet; the international office helps find one-room flats nearby (about ₩400,000–600,000/month).' }[l];
  }
  const [a, b] = fee.map((n) => fmt(n, l));
  return {
    vi: `KTX trong khuôn viên, phòng 2–4 người, chi phí ${a} – ${b} ₩/học kỳ. ${s.region === 'SEOUL' ? 'Sinh hoạt phí ngoài KTX tại Seoul khoảng 800.000 – 1.100.000 ₩/tháng.' : 'Sinh hoạt phí tại đây khoảng 600.000 – 850.000 ₩/tháng.'}`,
    ko: `캠퍼스 내 기숙사(2–4인실), 학기당 ${a}–${b}원. ${s.region === 'SEOUL' ? '서울 생활비는 월 80만–110만 원 정도입니다.' : '생활비는 월 60만–85만 원 정도입니다.'}`,
    en: `On-campus dorms (2–4 per room), ₩${a}–${b} per semester. ${s.region === 'SEOUL' ? 'Living costs in Seoul are about ₩800,000–1,100,000 per month.' : 'Living costs here are about ₩600,000–850,000 per month.'}`,
  }[l];
}

const GALLERY: L3[] = [
  { vi: 'Khuôn viên chính', ko: '메인 캠퍼스', en: 'Main campus' },
  { vi: 'Thư viện', ko: '도서관', en: 'Library' },
  { vi: 'Ký túc xá', ko: '기숙사', en: 'Dormitory' },
  { vi: 'Giảng đường', ko: '강의실', en: 'Lecture hall' },
  { vi: 'Lễ hội trường', ko: '학교 축제', en: 'Campus festival' },
  { vi: 'Phòng thí nghiệm', ko: '실험실', en: 'Laboratory' },
  { vi: 'Căng-tin', ko: '학생식당', en: 'Cafeteria' },
];

/** Builds the full school. `majorNames[code]` gives the localized major name. */
export function buildSchool(s: UniversitySeed, majorNames: Record<string, L3>, activeMajors: Set<string>): SeedSchool {
  const r = createRng(hash(s.slug));
  const pr = programs(s, r, activeMajors);
  const hasEnglish = pr.some((p) => p.lang !== 'KOREAN');
  const dorm = s.kind === 'TECH' || chance(r, 0.88);
  const dormFee: [number, number] | null = dorm
    ? (() => {
      const lo = s.region === 'SEOUL' ? int(r, 1_500_000, 2_100_000) : int(r, 800_000, 1_400_000);
      return [roundTo(lo, 50_000), roundTo(lo * (1.4 + r() * 0.4), 50_000)];
    })()
    : null;
  const levels = new Set(pr.map((p) => (p.level === 'MASTER' || p.level === 'DOCTOR' ? 'POSTGRAD' : p.level)));
  const galleryIdx = sample(r, GALLERY.map((_, i) => i), int(r, 3, 6));
  const majorName = (l: Lang) => (code: string) => majorNames[code]?.[l] ?? code;
  const loc = Object.fromEntries(
    (['vi', 'ko', 'en'] as Lang[]).map((l): [Lang, SeedSchoolLocale] => [l, {
      name: { vi: s.vi, ko: s.ko, en: s.en }[l],
      overview: overview(s, l, majorName(l)),
      highlights: highlights(s, l, majorName(l), createRng(hash(s.slug + l))),
      admissionByLevel: Object.fromEntries([...levels].map((lv) => [lv, ADMISSION[lv].map((x) => x[l])])),
      dorm: dormText(s, l, dormFee),
      gallery: galleryIdx.map((i) => GALLERY[i][l]),
    }]),
  ) as Record<Lang, SeedSchoolLocale>;

  return {
    slug: s.slug, ko: s.ko, region: s.region, city: s.city, addr: s.addr, tier: s.tier, own: s.own, founded: s.founded,
    students: s.students, intl: s.intl, dorm, dormFee, appFee: roundTo(int(r, 50_000, 150_000), 10_000), featured: 0, web: s.web,
    pr, scholarships: scholarships(s, r, hasEnglish), loc, status: s.status ?? 'PUBLISHED',
  };
}
