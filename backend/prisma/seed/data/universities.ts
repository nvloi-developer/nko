/**
 * Extra schools for a realistic catalogue. Names/addresses are public facts; every number
 * (tuition, scholarships, student counts…) is SAMPLE data and the site shows them with the "[Mẫu]" prefix.
 * kind: UNIV = university with a Korean language centre, COLLEGE = 2–3 year college (전문대),
 * TECH = science institute (English-taught, no language course).
 */
export type SchoolKind = 'UNIV' | 'COLLEGE' | 'TECH';

export interface UniversitySeed {
  slug: string; ko: string; en: string; vi: string;
  region: string; city: string; addr: string;
  tier: 'TOP1' | 'TOP2' | 'TOP3' | null; own: 'NATIONAL' | 'PUBLIC' | 'PRIVATE'; founded: number;
  students: number; intl: number; kind: SchoolKind; web: string;
  /** Major codes the school is known for (always offered). */
  strong: string[];
  status?: 'DRAFT' | 'ARCHIVED';
}

const u = (
  slug: string, ko: string, en: string, vi: string, region: string, city: string, addr: string,
  tier: UniversitySeed['tier'], own: UniversitySeed['own'], founded: number, students: number, intl: number,
  kind: SchoolKind, web: string, strong: string[], status?: UniversitySeed['status'],
): UniversitySeed => ({ slug, ko, en, vi, region, city, addr, tier, own, founded, students, intl, kind, web, strong, status });

export const UNIVERSITIES: UniversitySeed[] = [
  // ── Seoul
  u('snu', '서울대학교', 'Seoul National University', 'Đại học Quốc gia Seoul', 'SEOUL', 'Gwanak-gu, Seoul', '1 Gwanak-ro, Gwanak-gu, Seoul', 'TOP1', 'NATIONAL', 1946, 28000, 4600, 'UNIV', 'snu.ac.kr', ['CS', 'EE', 'ECON', 'BIO']),
  u('sungkyunkwan', '성균관대학교', 'Sungkyunkwan University', 'Đại học Sungkyunkwan', 'SEOUL', 'Jongno-gu, Seoul', '25-2 Sungkyunkwan-ro, Jongno-gu, Seoul', 'TOP1', 'PRIVATE', 1946, 32000, 5100, 'UNIV', 'skku.edu', ['CS', 'BIZ', 'EE', 'AI']),
  u('sogang', '서강대학교', 'Sogang University', 'Đại học Sogang', 'SEOUL', 'Mapo-gu, Seoul', '35 Baekbeom-ro, Mapo-gu, Seoul', 'TOP1', 'PRIVATE', 1960, 12000, 1900, 'UNIV', 'sogang.ac.kr', ['BIZ', 'ECON', 'MEDIA', 'KOR']),
  u('chung-ang', '중앙대학교', 'Chung-Ang University', 'Đại học Chung-Ang', 'SEOUL', 'Dongjak-gu, Seoul', '84 Heukseok-ro, Dongjak-gu, Seoul', 'TOP2', 'PRIVATE', 1918, 33000, 4300, 'UNIV', 'cau.ac.kr', ['FILM', 'MEDIA', 'PERF', 'BIZ']),
  u('ewha', '이화여자대학교', 'Ewha Womans University', 'Đại học Nữ Ewha', 'SEOUL', 'Seodaemun-gu, Seoul', '52 Ewhayeodae-gil, Seodaemun-gu, Seoul', 'TOP2', 'PRIVATE', 1886, 22000, 3200, 'UNIV', 'ewha.ac.kr', ['DESIGN', 'KOR', 'NURS', 'MEDIA']),
  u('hufs', '한국외국어대학교', 'Hankuk University of Foreign Studies', 'Đại học Ngoại ngữ Hankuk', 'SEOUL', 'Dongdaemun-gu, Seoul', '107 Imun-ro, Dongdaemun-gu, Seoul', 'TOP2', 'PRIVATE', 1954, 25000, 3600, 'UNIV', 'hufs.ac.kr', ['INTL', 'KOR', 'EDU', 'LOG']),
  u('konkuk', '건국대학교', 'Konkuk University', 'Đại học Konkuk', 'SEOUL', 'Gwangjin-gu, Seoul', '120 Neungdong-ro, Gwangjin-gu, Seoul', 'TOP2', 'PRIVATE', 1946, 26000, 3900, 'UNIV', 'konkuk.ac.kr', ['BIZ', 'BIO', 'ARCH', 'DESIGN']),
  u('dongguk', '동국대학교', 'Dongguk University', 'Đại học Dongguk', 'SEOUL', 'Jung-gu, Seoul', '30 Pildong-ro 1-gil, Jung-gu, Seoul', 'TOP2', 'PRIVATE', 1906, 21000, 3100, 'UNIV', 'dongguk.edu', ['FILM', 'PERF', 'BIZ', 'LAW']),
  u('hongik', '홍익대학교', 'Hongik University', 'Đại học Hongik', 'SEOUL', 'Mapo-gu, Seoul', '94 Wausan-ro, Mapo-gu, Seoul', 'TOP2', 'PRIVATE', 1946, 20000, 2700, 'UNIV', 'hongik.ac.kr', ['DESIGN', 'ARCH', 'GAME', 'CS']),
  u('uos', '서울시립대학교', 'University of Seoul', 'Đại học Thành phố Seoul', 'SEOUL', 'Dongdaemun-gu, Seoul', '163 Seoulsiripdae-ro, Dongdaemun-gu, Seoul', 'TOP2', 'PUBLIC', 1918, 14000, 1300, 'UNIV', 'uos.ac.kr', ['CIVIL', 'ARCH', 'ECON', 'ACC']),
  u('kookmin', '국민대학교', 'Kookmin University', 'Đại học Kookmin', 'SEOUL', 'Seongbuk-gu, Seoul', '77 Jeongneung-ro, Seongbuk-gu, Seoul', 'TOP3', 'PRIVATE', 1946, 21000, 2600, 'UNIV', 'kookmin.ac.kr', ['AUTO', 'DESIGN', 'BIZ', 'CS']),
  u('soongsil', '숭실대학교', 'Soongsil University', 'Đại học Soongsil', 'SEOUL', 'Dongjak-gu, Seoul', '369 Sangdo-ro, Dongjak-gu, Seoul', 'TOP3', 'PRIVATE', 1897, 17000, 2400, 'UNIV', 'ssu.ac.kr', ['CS', 'AI', 'BIZ', 'LOG']),
  u('seoultech', '서울과학기술대학교', 'Seoul National University of Science and Technology', 'Đại học KHKT Quốc gia Seoul', 'SEOUL', 'Nowon-gu, Seoul', '232 Gongneung-ro, Nowon-gu, Seoul', 'TOP3', 'NATIONAL', 1910, 16000, 1800, 'UNIV', 'seoultech.ac.kr', ['MECH', 'EE', 'CIVIL', 'DESIGN']),
  u('sookmyung', '숙명여자대학교', "Sookmyung Women's University", 'Đại học Nữ Sookmyung', 'SEOUL', 'Yongsan-gu, Seoul', '100 Cheongpa-ro 47-gil, Yongsan-gu, Seoul', 'TOP3', 'PRIVATE', 1906, 13000, 1700, 'UNIV', 'sookmyung.ac.kr', ['MEDIA', 'FOOD', 'BIZ', 'DESIGN']),
  u('kwangwoon', '광운대학교', 'Kwangwoon University', 'Đại học Kwangwoon', 'SEOUL', 'Nowon-gu, Seoul', '20 Kwangwoon-ro, Nowon-gu, Seoul', 'TOP3', 'PRIVATE', 1934, 11000, 1200, 'UNIV', 'kw.ac.kr', ['EE', 'CS', 'AI', 'MEDIA']),
  u('myongji', '명지대학교', 'Myongji University', 'Đại học Myongji', 'SEOUL', 'Seodaemun-gu, Seoul', '34 Geobukgol-ro, Seodaemun-gu, Seoul', 'TOP3', 'PRIVATE', 1948, 17000, 2100, 'UNIV', 'mju.ac.kr', ['ARCH', 'BIZ', 'KOR', 'ECON']),
  u('sangmyung', '상명대학교', 'Sangmyung University', 'Đại học Sangmyung', 'SEOUL', 'Jongno-gu, Seoul', '20 Hongjimun 2-gil, Jongno-gu, Seoul', null, 'PRIVATE', 1937, 12000, 1400, 'UNIV', 'smu.ac.kr', ['PERF', 'DESIGN', 'GAME', 'MEDIA']),
  u('seokyeong', '서경대학교', 'Seokyeong University', 'Đại học Seokyeong', 'SEOUL', 'Seongbuk-gu, Seoul', '124 Seogyeong-ro, Seongbuk-gu, Seoul', null, 'PRIVATE', 1947, 8000, 1500, 'UNIV', 'skuniv.ac.kr', ['BEAUTY', 'PERF', 'BIZ']),
  u('seoil', '서일대학교', 'Seoil University', 'Cao đẳng Seoil', 'SEOUL', 'Jungnang-gu, Seoul', '28 Yongmasan-ro 90-gil, Jungnang-gu, Seoul', null, 'PRIVATE', 1973, 6000, 900, 'COLLEGE', 'seoil.ac.kr', ['DESIGN', 'MEDIA', 'MECH']),
  // ── Gyeonggi
  u('dankook', '단국대학교', 'Dankook University', 'Đại học Dankook', 'GYEONGGI', 'Suji-gu, Yongin', '152 Jukjeon-ro, Suji-gu, Yongin', 'TOP3', 'PRIVATE', 1947, 29000, 2800, 'UNIV', 'dankook.ac.kr', ['PERF', 'BIZ', 'CS', 'NURS']),
  u('kyonggi', '경기대학교', 'Kyonggi University', 'Đại học Kyonggi', 'GYEONGGI', 'Yeongtong-gu, Suwon', '154-42 Gwanggyosan-ro, Yeongtong-gu, Suwon', 'TOP3', 'PRIVATE', 1947, 17000, 2300, 'UNIV', 'kyonggi.ac.kr', ['HOSP', 'ARCH', 'BIZ']),
  u('suwon', '수원대학교', 'University of Suwon', 'Đại học Suwon', 'GYEONGGI', 'Hwaseong', '17 Wauan-gil, Bongdam-eup, Hwaseong', null, 'PRIVATE', 1977, 12000, 1900, 'UNIV', 'suwon.ac.kr', ['FILM', 'CS', 'BIZ']),
  u('hankyong', '한경국립대학교', 'Hankyong National University', 'Đại học Quốc gia Hankyong', 'GYEONGGI', 'Anseong', '327 Jungang-ro, Anseong', null, 'NATIONAL', 1939, 9000, 700, 'UNIV', 'hknu.ac.kr', ['AGRI', 'CIVIL', 'MECH']),
  u('shingu', '신구대학교', 'Shingu University', 'Cao đẳng Shingu', 'GYEONGGI', 'Jungwon-gu, Seongnam', '377 Gwangmyeong-ro, Jungwon-gu, Seongnam', null, 'PRIVATE', 1974, 7000, 800, 'COLLEGE', 'shingu.ac.kr', ['DESIGN', 'BEAUTY', 'NURS']),
  u('bucheon', '부천대학교', 'Bucheon University', 'Cao đẳng Bucheon', 'GYEONGGI', 'Bucheon', '25 Sinheung-ro 56beon-gil, Bucheon', null, 'PRIVATE', 1958, 8000, 1100, 'COLLEGE', 'bc.ac.kr', ['HOSP', 'BEAUTY', 'AUTO', 'MECH']),
  u('kyungbok', '경복대학교', 'Kyungbok University', 'Cao đẳng Kyungbok', 'GYEONGGI', 'Namyangju', '425 Gyeongbokdae-ro, Jinjeop-eup, Namyangju', null, 'PRIVATE', 1992, 6500, 600, 'COLLEGE', 'kbu.ac.kr', ['NURS', 'BEAUTY', 'HOSP'], 'DRAFT'),
  // ── Incheon
  u('inha', '인하대학교', 'Inha University', 'Đại học Inha', 'INCHEON', 'Michuhol-gu, Incheon', '100 Inha-ro, Michuhol-gu, Incheon', 'TOP2', 'PRIVATE', 1954, 22000, 3300, 'UNIV', 'inha.ac.kr', ['LOG', 'MECH', 'CS', 'EE']),
  u('incheon-national', '인천대학교', 'Incheon National University', 'Đại học Quốc gia Incheon', 'INCHEON', 'Yeonsu-gu, Incheon', '119 Academy-ro, Yeonsu-gu, Incheon', 'TOP3', 'NATIONAL', 1979, 15000, 1600, 'UNIV', 'inu.ac.kr', ['LOG', 'BIZ', 'BIO']),
  u('incheon-jaeneung', '재능대학교', 'Jaeneung University', 'Cao đẳng Jaeneung', 'INCHEON', 'Dong-gu, Incheon', '178 Jaeneung-ro, Dong-gu, Incheon', null, 'PRIVATE', 1971, 5000, 700, 'COLLEGE', 'jeiu.ac.kr', ['HOSP', 'LOG', 'BEAUTY']),
  // ── Daejeon
  u('kaist', '한국과학기술원', 'KAIST', 'Viện KHCN Tiên tiến Hàn Quốc (KAIST)', 'DAEJEON', 'Yuseong-gu, Daejeon', '291 Daehak-ro, Yuseong-gu, Daejeon', 'TOP1', 'NATIONAL', 1971, 11000, 1400, 'TECH', 'kaist.ac.kr', ['CS', 'EE', 'AI', 'MECH']),
  u('hannam', '한남대학교', 'Hannam University', 'Đại học Hannam', 'DAEJEON', 'Daedeok-gu, Daejeon', '70 Hannam-ro, Daedeok-gu, Daejeon', 'TOP3', 'PRIVATE', 1956, 13000, 1800, 'UNIV', 'hnu.kr', ['BIZ', 'CHEM', 'KOR']),
  u('paichai', '배재대학교', 'Pai Chai University', 'Đại học Pai Chai', 'DAEJEON', 'Seo-gu, Daejeon', '155-40 Baejae-ro, Seo-gu, Daejeon', null, 'PRIVATE', 1885, 9000, 1600, 'UNIV', 'pcu.ac.kr', ['HOSP', 'KOR', 'GAME']),
  // ── Daegu / North Gyeongsang
  u('yeungnam', '영남대학교', 'Yeungnam University', 'Đại học Yeungnam', 'DAEGU', 'Gyeongsan (Daegu)', '280 Daehak-ro, Gyeongsan', 'TOP3', 'PRIVATE', 1947, 25000, 2900, 'UNIV', 'yu.ac.kr', ['MECH', 'CHEM', 'BIZ', 'AUTO']),
  u('daegu-univ', '대구대학교', 'Daegu University', 'Đại học Daegu', 'DAEGU', 'Gyeongsan (Daegu)', '201 Daegudae-ro, Gyeongsan', null, 'PRIVATE', 1956, 17000, 1500, 'UNIV', 'daegu.ac.kr', ['EDU', 'NURS', 'BIZ']),
  u('daegu-catholic', '대구가톨릭대학교', 'Daegu Catholic University', 'Đại học Công giáo Daegu', 'DAEGU', 'Gyeongsan (Daegu)', '13-13 Hayang-ro, Hayang-eup, Gyeongsan', null, 'PRIVATE', 1914, 14000, 1300, 'UNIV', 'cu.ac.kr', ['NURS', 'FOOD', 'BIZ']),
  u('yeungjin', '영진전문대학교', 'Yeungjin University', 'Cao đẳng Yeungjin', 'DAEGU', 'Buk-gu, Daegu', '35 Bokhyeon-ro, Buk-gu, Daegu', null, 'PRIVATE', 1977, 9000, 1000, 'COLLEGE', 'yju.ac.kr', ['CS', 'MECH', 'AUTO', 'HOSP']),
  u('postech', '포항공과대학교', 'POSTECH', 'Đại học KHCN Pohang (POSTECH)', 'OTHER', 'Nam-gu, Pohang', '77 Cheongam-ro, Nam-gu, Pohang', 'TOP1', 'PRIVATE', 1986, 3500, 500, 'TECH', 'postech.ac.kr', ['CHEM', 'CS', 'MECH', 'BIO']),
  // ── Busan / Ulsan / South Gyeongsang
  u('pukyong', '부경대학교', 'Pukyong National University', 'Đại học Quốc gia Pukyong', 'BUSAN', 'Nam-gu, Busan', '45 Yongso-ro, Nam-gu, Busan', 'TOP3', 'NATIONAL', 1941, 22000, 2000, 'UNIV', 'pknu.ac.kr', ['FOOD', 'LOG', 'MECH']),
  u('kyungsung', '경성대학교', 'Kyungsung University', 'Đại học Kyungsung', 'BUSAN', 'Nam-gu, Busan', '309 Suyeong-ro, Nam-gu, Busan', null, 'PRIVATE', 1955, 13000, 1500, 'UNIV', 'ks.ac.kr', ['PERF', 'DESIGN', 'HOSP']),
  u('bufs', '부산외국어대학교', 'Busan University of Foreign Studies', 'Đại học Ngoại ngữ Busan', 'BUSAN', 'Geumjeong-gu, Busan', '65 Geumsaem-ro 485beon-gil, Geumjeong-gu, Busan', null, 'PRIVATE', 1981, 9000, 1700, 'UNIV', 'bufs.ac.kr', ['INTL', 'KOR', 'LOG']),
  u('silla', '신라대학교', 'Silla University', 'Đại học Silla', 'BUSAN', 'Sasang-gu, Busan', '140 Baegyang-daero 700beon-gil, Sasang-gu, Busan', null, 'PRIVATE', 1954, 9000, 1200, 'UNIV', 'silla.ac.kr', ['HOSP', 'BEAUTY', 'NURS']),
  u('dongeui', '동의대학교', 'Dong-eui University', 'Đại học Dong-eui', 'BUSAN', 'Busanjin-gu, Busan', '176 Eomgwang-ro, Busanjin-gu, Busan', null, 'PRIVATE', 1977, 17000, 1300, 'UNIV', 'deu.ac.kr', ['GAME', 'FILM', 'MECH'], 'ARCHIVED'),
  u('ulsan', '울산대학교', 'University of Ulsan', 'Đại học Ulsan', 'ULSAN', 'Nam-gu, Ulsan', '93 Daehak-ro, Nam-gu, Ulsan', 'TOP3', 'PRIVATE', 1970, 14000, 1600, 'UNIV', 'ulsan.ac.kr', ['MECH', 'CHEM', 'AUTO', 'EE']),
  u('unist', '울산과학기술원', 'UNIST', 'Viện KHCN Quốc gia Ulsan (UNIST)', 'ULSAN', 'Ulju-gun, Ulsan', '50 UNIST-gil, Ulju-gun, Ulsan', 'TOP2', 'NATIONAL', 2007, 4500, 600, 'TECH', 'unist.ac.kr', ['AI', 'CHEM', 'BIO', 'EE']),
  u('gyeongsang-national', '경상국립대학교', 'Gyeongsang National University', 'Đại học Quốc gia Gyeongsang', 'OTHER', 'Jinju', '501 Jinju-daero, Jinju', 'TOP3', 'NATIONAL', 1948, 24000, 1400, 'UNIV', 'gnu.ac.kr', ['AGRI', 'MECH', 'BIO']),
  // ── Gwangju / Jeolla
  u('chonnam-national', '전남대학교', 'Chonnam National University', 'Đại học Quốc gia Chonnam', 'GWANGJU', 'Buk-gu, Gwangju', '77 Yongbong-ro, Buk-gu, Gwangju', 'TOP2', 'NATIONAL', 1952, 27000, 2500, 'UNIV', 'jnu.ac.kr', ['EE', 'BIO', 'BIZ', 'AGRI']),
  u('chosun', '조선대학교', 'Chosun University', 'Đại học Chosun', 'GWANGJU', 'Dong-gu, Gwangju', '309 Pilmun-daero, Dong-gu, Gwangju', 'TOP3', 'PRIVATE', 1946, 21000, 1700, 'UNIV', 'chosun.ac.kr', ['NURS', 'MECH', 'DESIGN']),
  u('honam', '호남대학교', 'Honam University', 'Đại học Honam', 'GWANGJU', 'Gwangsan-gu, Gwangju', '417 Eodeung-daero, Gwangsan-gu, Gwangju', null, 'PRIVATE', 1978, 8000, 1100, 'UNIV', 'honam.ac.kr', ['BEAUTY', 'HOSP', 'MEDIA']),
  u('jeonbuk-national', '전북대학교', 'Jeonbuk National University', 'Đại học Quốc gia Jeonbuk', 'JEOLLA', 'Deokjin-gu, Jeonju', '567 Baekje-daero, Deokjin-gu, Jeonju', 'TOP2', 'NATIONAL', 1947, 26000, 2600, 'UNIV', 'jbnu.ac.kr', ['BIO', 'AGRI', 'KOR', 'CS']),
  u('wonkwang', '원광대학교', 'Wonkwang University', 'Đại học Wonkwang', 'JEOLLA', 'Iksan', '460 Iksan-daero, Iksan', null, 'PRIVATE', 1946, 15000, 1400, 'UNIV', 'wku.ac.kr', ['NURS', 'BEAUTY', 'FOOD']),
  u('woosuk', '우석대학교', 'Woosuk University', 'Đại học Woosuk', 'JEOLLA', 'Wanju', '443 Samnye-ro, Samnye-eup, Wanju', null, 'PRIVATE', 1979, 8000, 1000, 'UNIV', 'woosuk.ac.kr', ['NURS', 'KOR', 'FOOD'], 'DRAFT'),
  // ── Gangwon / Chungcheong / Jeju
  u('kangwon-national', '강원대학교', 'Kangwon National University', 'Đại học Quốc gia Kangwon', 'GANGWON', 'Chuncheon', '1 Gangwondaehak-gil, Chuncheon', 'TOP3', 'NATIONAL', 1947, 24000, 1500, 'UNIV', 'kangwon.ac.kr', ['BIO', 'AGRI', 'EDU']),
  u('hallym', '한림대학교', 'Hallym University', 'Đại học Hallym', 'GANGWON', 'Chuncheon', '1 Hallymdaehak-gil, Chuncheon', null, 'PRIVATE', 1982, 10000, 1000, 'UNIV', 'hallym.ac.kr', ['NURS', 'MEDIA', 'BIZ']),
  u('sangji', '상지대학교', 'Sangji University', 'Đại học Sangji', 'GANGWON', 'Wonju', '83 Sangjidae-gil, Wonju', null, 'PRIVATE', 1955, 8000, 900, 'UNIV', 'sangji.ac.kr', ['FOOD', 'NURS', 'BIZ']),
  u('chungbuk-national', '충북대학교', 'Chungbuk National University', 'Đại học Quốc gia Chungbuk', 'CHUNGCHEONG', 'Seowon-gu, Cheongju', '1 Chungdae-ro, Seowon-gu, Cheongju', 'TOP3', 'NATIONAL', 1951, 20000, 1800, 'UNIV', 'chungbuk.ac.kr', ['EE', 'BIO', 'CS']),
  u('sunmoon', '선문대학교', 'Sun Moon University', 'Đại học Sun Moon', 'CHUNGCHEONG', 'Asan', '70 Sunmoon-ro 221beon-gil, Asan', null, 'PRIVATE', 1972, 10000, 2000, 'UNIV', 'sunmoon.ac.kr', ['KOR', 'INTL', 'AUTO']),
  u('hoseo', '호서대학교', 'Hoseo University', 'Đại học Hoseo', 'CHUNGCHEONG', 'Asan', '20 Hoseo-ro 79beon-gil, Baebang-eup, Asan', null, 'PRIVATE', 1978, 12000, 1500, 'UNIV', 'hoseo.ac.kr', ['GAME', 'MECH', 'FOOD']),
  u('semyung', '세명대학교', 'Semyung University', 'Đại học Semyung', 'CHUNGCHEONG', 'Jecheon', '65 Semyeong-ro, Jecheon', null, 'PRIVATE', 1991, 8000, 900, 'UNIV', 'semyung.ac.kr', ['BEAUTY', 'NURS', 'MEDIA']),
  u('jeju-national', '제주대학교', 'Jeju National University', 'Đại học Quốc gia Jeju', 'JEJU', 'Jeju-si, Jeju', '102 Jejudaehak-ro, Jeju-si, Jeju', 'TOP3', 'NATIONAL', 1952, 13000, 1100, 'UNIV', 'jejunu.ac.kr', ['HOSP', 'BIO', 'FOOD']),
  u('jeju-tourism', '제주관광대학교', 'Jeju Tourism University', 'Cao đẳng Du lịch Jeju', 'JEJU', 'Jeju-si, Jeju', '225 Aeyong-ro, Aewol-eup, Jeju-si, Jeju', null, 'PRIVATE', 1993, 4000, 800, 'COLLEGE', 'jtu.ac.kr', ['HOSP', 'FOOD', 'BEAUTY']),
];
