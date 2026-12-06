/**
 * Demo Cẩm nang posts. Text is written for the demo (real-sounding, but numbers are examples — the content team
 * replaces them). Body = a tiny block list turned into Tiptap JSON by steps/posts.ts.
 */
export type Block =
  | ['h', string]
  | ['p', string]
  | ['ul', string[]]
  | ['ol', string[]]
  | ['tip', string]
  | ['quote', string]
  | ['check', string, [string, string?][]]
  | ['cost', string, string, [string, number][]]
  | ['schools', number]
  | ['faq', [string, string][]]
  | ['sch', { title: string; benefit: string; deadline: string }]
  | ['link', string, string, string]; // text before, link text, post slug

export type CategoryCode = 'guide' | 'scholarship' | 'cost' | 'story';

export interface SeedPostLocale { title: string; summary: string; quick: string[]; body: Block[] }
export interface SeedPost {
  slug: string;
  category: CategoryCode;
  /** First = primary. Empty = Kinh nghiệm chung. */
  stages: number[];
  /** Author key — see AUTHORS in steps/posts.ts. */
  author: 'super' | 'ha' | 'huy' | 'mai' | 'demo';
  daysAgo: number;
  /** Relative reading popularity (drives demo views). */
  pop: number;
  state?: 'PUBLISHED' | 'IN_REVIEW' | 'RETURNED' | 'DRAFT' | 'SCHEDULED';
  pinned?: boolean;
  schools?: number;
  vi: SeedPostLocale;
  ko?: SeedPostLocale;
  en?: SeedPostLocale;
}

export const POST_CATEGORIES: { code: CategoryCode; vi: string; ko: string; en: string }[] = [
  { code: 'guide', vi: 'Hướng dẫn', ko: '가이드', en: 'Guides' },
  { code: 'scholarship', vi: 'Học bổng', ko: '장학금', en: 'Scholarships' },
  { code: 'cost', vi: 'Chi phí', ko: '비용', en: 'Costs' },
  { code: 'story', vi: 'Câu chuyện học viên', ko: '학생 이야기', en: 'Student stories' },
];

export const SEED_POSTS: SeedPost[] = [
  /* ---------- 1. Tìm hiểu & chọn trường ---------- */
  {
    slug: 'bat-dau-du-hoc-han-tu-dau', category: 'guide', stages: [1], author: 'super', daysAgo: 60, pop: 10, pinned: true, schools: 3,
    vi: {
      title: 'Bắt đầu du học Hàn từ đâu? Lộ trình 6 chặng cho người mới',
      summary: 'Bức tranh toàn cảnh từ lúc tìm hiểu đến khi tốt nghiệp: mỗi chặng cần làm gì, mất bao lâu và nên đọc gì tiếp theo.',
      quick: ['Cả hành trình thường mất 6–9 tháng trước ngày bay.', 'Chọn hệ học (tiếng hay chuyên ngành) trước, rồi mới chọn trường.', 'Chuẩn bị tài chính sớm là việc tốn thời gian nhất.'],
      body: [
        ['p', 'Nếu bạn mới nghĩ đến du học Hàn Quốc, rất dễ bị ngợp vì quá nhiều thông tin. Bài này chia hành trình thành 6 chặng, giống các ga trên một tuyến tàu điện: đi lần lượt từng ga, không cần biết hết mọi thứ ngay từ đầu.'],
        ['h', 'Chặng 1 — Tìm hiểu & chọn trường'],
        ['p', 'Xác định bạn muốn học tiếng Hàn trước (hệ D-4) hay vào thẳng chuyên ngành (hệ D-2). Sau đó lọc trường theo khu vực, học phí và chứng chỉ TOPIK bạn có.'],
        ['h', 'Chặng 2 — Chuẩn bị hồ sơ'],
        ['p', 'Học bạ, bằng tốt nghiệp, sổ tiết kiệm, giấy tờ gia đình… cần dịch thuật công chứng và hợp pháp hoá. Đây là chặng dễ sai sót nhất.'],
        ['h', 'Chặng 3 — Visa & nhập cảnh'],
        ['p', 'Sau khi có giấy báo nhập học, bạn nộp hồ sơ xin visa tại Đại sứ quán hoặc Tổng lãnh sự quán Hàn Quốc.'],
        ['check', 'Việc nên làm ngay trong tuần này', [['Xác định hệ học: tiếng Hàn hay chuyên ngành', 'Quyết định này ảnh hưởng đến mọi bước sau'], ['Ước lượng ngân sách năm đầu', 'Học phí + ký túc xá + sinh hoạt'], ['Liệt kê 5–7 trường quan tâm', 'Dùng bộ lọc Tìm trường của NKO']]],
        ['tip', 'Đừng chọn trường chỉ vì bạn bè học ở đó. Mỗi người có ngân sách và mục tiêu khác nhau.'],
        ['schools', 3],
        ['link', 'Chặng tiếp theo, bạn có thể đọc: ', 'Checklist hồ sơ du học Hàn đầy đủ nhất', 'checklist-ho-so-du-hoc-han'],
      ],
    },
    ko: {
      title: '한국 유학, 어디서부터 시작할까? 초보자를 위한 6단계',
      summary: '알아보기부터 졸업까지 전체 그림: 단계별로 무엇을 하고 얼마나 걸리는지 정리했습니다.',
      quick: ['출국 전 보통 6~9개월이 걸립니다.', '학교보다 과정(어학/전공)을 먼저 정하세요.', '재정 준비가 가장 오래 걸립니다.'],
      body: [['p', '한국 유학을 처음 생각한다면 정보가 너무 많아 막막할 수 있습니다. 이 글은 여정을 지하철 노선처럼 6개 역으로 나누었습니다.'], ['tip', '친구가 다닌다는 이유만으로 학교를 고르지 마세요.']],
    },
    en: {
      title: 'Where to start with studying in Korea: a 6-stage roadmap',
      summary: 'The whole picture from research to graduation: what each stage involves, how long it takes and what to read next.',
      quick: ['The journey usually takes 6–9 months before you fly.', 'Pick the programme type (language or degree) before the school.', 'Proof of finances takes the longest.'],
      body: [['p', 'If you are new to the idea of studying in Korea, the amount of information can be overwhelming. This guide splits the journey into 6 stations, like a metro line.'], ['tip', 'Do not pick a school only because your friends go there.']],
    },
  },
  {
    slug: 'chon-he-tieng-hay-chuyen-nganh', category: 'guide', stages: [1, 5], author: 'ha', daysAgo: 45, pop: 7, schools: 2,
    vi: {
      title: 'Nên học hệ tiếng (D-4) hay vào thẳng chuyên ngành (D-2)?',
      summary: 'So sánh hai con đường theo trình độ tiếng, chi phí và thời gian để bạn chọn đúng ngay từ đầu.',
      quick: ['Chưa có TOPIK 3: nên học hệ tiếng 6–12 tháng.', 'Có TOPIK 3–4: có thể nộp thẳng chuyên ngành.', 'Hệ tiếng rẻ hơn mỗi kỳ nhưng kéo dài tổng thời gian.'],
      body: [
        ['p', 'Đây là câu hỏi NKO nhận được nhiều nhất trong buổi tư vấn đầu tiên. Không có đáp án đúng cho tất cả, nhưng có vài tiêu chí rõ ràng.'],
        ['h', 'Khi nào nên học hệ tiếng'],
        ['ul', ['Bạn chưa có chứng chỉ TOPIK hoặc mới ở mức 1–2', 'Bạn muốn làm quen cuộc sống ở Hàn trước khi chọn ngành', 'Hồ sơ học tập có khoảng trống cần giải thích']],
        ['h', 'Khi nào nên vào thẳng chuyên ngành'],
        ['ul', ['Bạn đã có TOPIK 3 trở lên (một số trường yêu cầu 4)', 'Bạn chắc chắn ngành mình muốn học', 'Bạn muốn tiết kiệm tổng thời gian']],
        ['quote', 'Học hệ tiếng 1 năm giúp em tự tin hơn hẳn khi vào chuyên ngành, dù tốn thêm một khoản. — Học viên NKO, khoá 2025'],
        ['schools', 2],
      ],
    },
  },
  {
    slug: 'top-truong-seoul-hoc-phi-hop-ly', category: 'cost', stages: [1], author: 'mai', daysAgo: 30, pop: 8, schools: 4,
    vi: {
      title: 'Các trường ở Seoul có học phí hợp lý cho sinh viên Việt Nam',
      summary: 'Gợi ý trường ở Seoul có học phí hệ tiếng dưới mức trung bình, kèm ký túc xá và tỷ lệ visa tốt.',
      quick: ['Học phí hệ tiếng ở Seoul thường 6–7 triệu won/năm.', 'Ký túc xá giúp tiết kiệm 30–40% chi phí ở.', 'Nên xem cả tỷ lệ visa của trường.'],
      body: [
        ['p', 'Seoul là lựa chọn số một của nhiều bạn, nhưng chi phí cũng cao nhất. Danh sách dưới đây ưu tiên các trường cân bằng giữa chất lượng và học phí.'],
        ['cost', 'Chi phí năm đầu ước tính (hệ tiếng, Seoul)', 'Số liệu tham khảo, mỗi trường khác nhau', [['Học phí 4 kỳ', 6_800_000], ['Ký túc xá 12 tháng', 3_600_000], ['Bảo hiểm', 150_000], ['Sinh hoạt (ước tính)', 6_000_000]]],
        ['schools', 4],
        ['tip', 'Hỏi trường về học bổng kỳ đầu: nhiều trường giảm 20–30% cho sinh viên có điểm chuyên cần tốt.'],
      ],
    },
  },
  /* ---------- 2. Chuẩn bị hồ sơ ---------- */
  {
    slug: 'checklist-ho-so-du-hoc-han', category: 'guide', stages: [2], author: 'ha', daysAgo: 50, pop: 10, pinned: true,
    vi: {
      title: 'Checklist hồ sơ du học Hàn đầy đủ nhất (cập nhật 2026)',
      summary: 'Danh sách giấy tờ cần chuẩn bị, cái nào cần dịch thuật, cái nào cần hợp pháp hoá — tick dần từng mục.',
      quick: ['Bằng cấp và học bạ cần hợp pháp hoá lãnh sự.', 'Sổ tiết kiệm nên mở trước ít nhất 3–6 tháng.', 'Ảnh thẻ nền trắng 3.5×4.5 cm.'],
      body: [
        ['p', 'Hồ sơ đầy đủ ngay từ đầu giúp bạn tránh bị trường hoặc Đại sứ quán yêu cầu bổ sung — nguyên nhân phổ biến nhất làm chậm cả lộ trình.'],
        ['check', 'Giấy tờ cá nhân', [['Hộ chiếu còn hạn trên 1 năm'], ['Ảnh thẻ 3.5×4.5 cm nền trắng', 'Chụp trong vòng 3 tháng'], ['Căn cước công dân bản sao công chứng']]],
        ['check', 'Giấy tờ học tập', [['Bằng tốt nghiệp THPT / Đại học', 'Dịch thuật + hợp pháp hoá'], ['Học bạ / bảng điểm', 'Dịch thuật + hợp pháp hoá'], ['Chứng chỉ TOPIK (nếu có)']]],
        ['check', 'Giấy tờ tài chính', [['Sổ tiết kiệm tối thiểu theo yêu cầu trường'], ['Xác nhận số dư ngân hàng'], ['Giấy tờ chứng minh thu nhập của bố mẹ']]],
        ['faq', [['Hợp pháp hoá lãnh sự mất bao lâu?', 'Thường 5–10 ngày làm việc tuỳ thời điểm. Nên làm sớm vì mùa cao điểm có thể lâu hơn.'], ['Sổ tiết kiệm đứng tên ai?', 'Thường là bố mẹ hoặc chính học viên. Trường sẽ hướng dẫn cụ thể.']]],
        ['link', 'Bước tiếp theo: ', 'Phỏng vấn visa D-4: câu hỏi thường gặp', 'phong-van-visa-d4-cau-hoi-thuong-gap'],
      ],
    },
    en: {
      title: 'The complete Korea study-abroad document checklist (2026)',
      summary: 'Every document you need, which ones must be translated and which must be legalised — tick them off one by one.',
      quick: ['Diplomas and transcripts need consular legalisation.', 'Open the savings account 3–6 months ahead.', 'ID photos: 3.5×4.5 cm, white background.'],
      body: [['p', 'A complete file from the start keeps the school or embassy from asking for more papers.'], ['check', 'Personal documents', [['Passport valid for more than 1 year'], ['3.5×4.5 cm photo, white background']]]],
    },
  },
  {
    slug: 'chung-minh-tai-chinh-du-hoc-han', category: 'cost', stages: [2, 3], author: 'huy', daysAgo: 25, pop: 7,
    vi: {
      title: 'Chứng minh tài chính du học Hàn: cần bao nhiêu và chuẩn bị thế nào?',
      summary: 'Mức số dư thường gặp, thời gian gửi sổ và những lỗi khiến hồ sơ tài chính bị đánh giá thấp.',
      quick: ['Mức thường gặp: tương đương 10.000–20.000 USD.', 'Sổ nên được gửi trước 3–6 tháng.', 'Nguồn tiền cần giải thích được.'],
      body: [
        ['p', 'Chứng minh tài chính cho thấy gia đình đủ khả năng chi trả trong thời gian bạn học. Mỗi trường và mỗi hệ có mức yêu cầu khác nhau.'],
        ['h', 'Những lỗi hay gặp'],
        ['ol', ['Gửi sổ quá sát ngày nộp hồ sơ', 'Số dư không khớp với thu nhập khai báo', 'Thiếu giấy tờ giải thích nguồn tiền lớn']],
        ['tip', 'Giữ nguyên số dư cho đến khi có visa. Rút tiền giữa chừng có thể bị hỏi lại khi phỏng vấn.'],
      ],
    },
  },
  {
    slug: 'hoc-bong-chinh-phu-gks-2027', category: 'scholarship', stages: [2, 1], author: 'mai', daysAgo: 12, pop: 9,
    vi: {
      title: 'Học bổng Chính phủ Hàn Quốc GKS 2027: điều kiện và lịch nộp',
      summary: 'Học bổng toàn phần gồm học phí, vé máy bay và sinh hoạt phí. Ai đủ điều kiện và cần chuẩn bị gì từ bây giờ.',
      quick: ['Toàn phần: học phí + sinh hoạt + vé máy bay.', 'Thường mở đơn vào tháng 2–3 hằng năm.', 'GPA tối thiểu khoảng 80/100.'],
      body: [
        ['p', 'GKS (Global Korea Scholarship) là học bổng danh giá nhất dành cho sinh viên quốc tế, được Chính phủ Hàn Quốc tài trợ.'],
        ['sch', { title: 'GKS bậc Đại học 2027', benefit: 'Toàn phần + 1 năm học tiếng', deadline: '2027-03-15' }],
        ['h', 'Điều kiện cơ bản'],
        ['ul', ['Không mang quốc tịch Hàn Quốc', 'Dưới 25 tuổi (bậc Đại học)', 'GPA từ 80% trở lên']],
        ['tip', 'Bài luận là phần quyết định. Hãy bắt đầu viết trước hạn ít nhất 2 tháng.'],
      ],
    },
  },
  /* ---------- 3. Visa & nhập cảnh ---------- */
  {
    slug: 'phong-van-visa-d4-cau-hoi-thuong-gap', category: 'guide', stages: [3], author: 'huy', daysAgo: 40, pop: 9, pinned: true,
    vi: {
      title: 'Phỏng vấn visa D-4: 15 câu hỏi thường gặp và cách trả lời',
      summary: 'Những câu Đại sứ quán hay hỏi, vì sao họ hỏi và cách trả lời tự nhiên, trung thực.',
      quick: ['Trả lời ngắn, đúng sự thật, khớp với hồ sơ.', 'Nắm rõ tên trường, khu vực và kế hoạch học.', 'Chuẩn bị bằng tiếng Hàn cơ bản.'],
      body: [
        ['p', 'Phỏng vấn visa không phải để làm khó bạn, mà để xác nhận bạn thật sự đi học. Hiểu mục đích câu hỏi giúp bạn bình tĩnh hơn.'],
        ['faq', [['Vì sao bạn chọn Hàn Quốc?', 'Nói về mục tiêu học tập cụ thể, ngành nghề bạn muốn theo.'], ['Ai chi trả chi phí cho bạn?', 'Trả lời khớp với hồ sơ tài chính đã nộp.'], ['Sau khi học xong bạn định làm gì?', 'Nêu kế hoạch rõ ràng, thực tế.']]],
        ['tip', 'Luyện trả lời thành tiếng với người thân 2–3 lần trước ngày phỏng vấn.'],
      ],
    },
  },
  {
    slug: 'nhap-canh-han-quoc-lan-dau', category: 'guide', stages: [3, 4], author: 'ha', daysAgo: 20, pop: 6,
    vi: {
      title: 'Nhập cảnh Hàn Quốc lần đầu: mang gì, khai gì, ra sân bay rồi đi đâu',
      summary: 'Từ hành lý xách tay đến thủ tục ở sân bay Incheon và cách di chuyển về trường.',
      quick: ['Mang bản gốc giấy báo nhập học trong hành lý xách tay.', 'Đăng ký K-ETA không cần với visa D-2/D-4.', 'Đổi một ít won tiền mặt trước khi bay.'],
      body: [
        ['check', 'Hành lý xách tay bắt buộc', [['Hộ chiếu có visa'], ['Giấy báo nhập học bản gốc'], ['Một ít tiền mặt won'], ['Thuốc cá nhân kèm đơn']]],
        ['p', 'Ra khỏi sân bay, bạn có thể đi tàu AREX hoặc xe buýt sân bay về trung tâm. Nhiều trường có đón sinh viên mới vào đầu kỳ.'],
      ],
    },
  },
  /* ---------- 4. Những ngày đầu ở Hàn ---------- */
  {
    slug: 'tuan-dau-tien-o-han', category: 'guide', stages: [4], author: 'demo', daysAgo: 35, pop: 8, pinned: true,
    vi: {
      title: 'Tuần đầu tiên ở Hàn: 7 việc cần làm ngay',
      summary: 'Đăng ký thẻ người nước ngoài, mở tài khoản, mua SIM, đăng ký bảo hiểm… theo đúng thứ tự.',
      quick: ['Đăng ký thẻ người nước ngoài trong 90 ngày.', 'Mở tài khoản ngân hàng gần trường.', 'Bảo hiểm y tế quốc dân là bắt buộc.'],
      body: [
        ['ol', ['Nhận phòng ký túc xá và làm thủ tục với trường', 'Mua SIM điện thoại', 'Mở tài khoản ngân hàng', 'Đặt lịch đăng ký thẻ người nước ngoài (ARC)', 'Đăng ký bảo hiểm y tế', 'Làm thẻ giao thông T-money', 'Tham gia buổi định hướng của trường']],
        ['tip', 'Đặt lịch hẹn ở phòng xuất nhập cảnh qua website HiKorea càng sớm càng tốt — đầu kỳ rất đông.'],
      ],
    },
  },
  {
    slug: 'chi-phi-sinh-hoat-mot-thang-o-seoul', category: 'cost', stages: [4, 6], author: 'mai', daysAgo: 15, pop: 9,
    vi: {
      title: 'Một tháng ở Seoul hết bao nhiêu tiền? Bảng chi tiêu thực tế của sinh viên',
      summary: 'Tiền nhà, ăn uống, đi lại, điện thoại — con số thực tế và mẹo tiết kiệm từ học viên đang sống ở Seoul.',
      quick: ['Trung bình 800.000–1.000.000 won/tháng.', 'Ăn ở căng tin trường rẻ hơn 40%.', 'Thẻ giao thông sinh viên được giảm giá.'],
      body: [
        ['cost', 'Chi tiêu một tháng (ở ký túc xá)', 'Số liệu tham khảo từ học viên NKO năm 2026', [['Ký túc xá', 300_000], ['Ăn uống', 350_000], ['Đi lại', 60_000], ['Điện thoại', 35_000], ['Chi tiêu khác', 150_000]]],
        ['tip', 'Nấu ăn chung với bạn cùng phòng giúp giảm gần một nửa tiền ăn.'],
      ],
    },
  },
  /* ---------- 5. Học tập & lên chuyên ngành ---------- */
  {
    slug: 'len-chuyen-nganh-sau-he-tieng', category: 'guide', stages: [5], author: 'ha', daysAgo: 28, pop: 7, schools: 3,
    vi: {
      title: 'Lên chuyên ngành sau hệ tiếng: thời điểm, điều kiện và đổi visa',
      summary: 'Khi nào nên nộp, cần TOPIK mấy, và thủ tục đổi từ visa D-4 sang D-2 ngay tại Hàn.',
      quick: ['Nộp hồ sơ chuyên ngành trước kỳ nhập học 4–6 tháng.', 'Phần lớn trường yêu cầu TOPIK 3.', 'Đổi visa tại phòng xuất nhập cảnh, không cần về nước.'],
      body: [
        ['p', 'Nhiều bạn học hệ tiếng xong mới bắt đầu tìm trường chuyên ngành — lúc đó thường đã muộn. Hãy lên kế hoạch từ kỳ thứ hai của hệ tiếng.'],
        ['check', 'Chuẩn bị đổi visa D-4 → D-2', [['Giấy báo nhập học chuyên ngành'], ['Chứng chỉ TOPIK'], ['Chứng minh tài chính mới'], ['Thẻ người nước ngoài']]],
        ['schools', 3],
      ],
    },
  },
  {
    slug: 'hoc-bong-ky-dau-cho-sinh-vien-quoc-te', category: 'scholarship', stages: [5, 1], author: 'huy', daysAgo: 8, pop: 6,
    vi: {
      title: 'Học bổng kỳ đầu và học bổng TOPIK ở các trường Hàn',
      summary: 'Nhiều trường giảm 30–100% học phí theo cấp TOPIK. Cách đọc điều kiện và giữ học bổng các kỳ sau.',
      quick: ['TOPIK 4 thường được giảm 30–50%.', 'Học bổng kỳ sau dựa vào GPA kỳ trước.', 'Hỏi trường trước khi nộp hồ sơ.'],
      body: [
        ['sch', { title: 'Học bổng TOPIK kỳ đầu', benefit: 'Giảm 30–100% học phí', deadline: '' }],
        ['p', 'Mức giảm phụ thuộc cấp TOPIK lúc nhập học. Từ kỳ thứ hai, học bổng thường xét theo điểm trung bình.'],
      ],
    },
  },
  /* ---------- 6. Làm thêm, tốt nghiệp & sau du học ---------- */
  {
    slug: 'lam-them-dung-luat-o-han', category: 'guide', stages: [6, 4], author: 'super', daysAgo: 22, pop: 9, pinned: true,
    vi: {
      title: 'Làm thêm đúng luật ở Hàn: số giờ được phép và giấy phép cần có',
      summary: 'Sinh viên được làm bao nhiêu giờ, cần xin phép thế nào và những công việc nên tránh.',
      quick: ['Phải xin giấy phép làm thêm trước khi đi làm.', 'Số giờ phụ thuộc hệ học và cấp TOPIK.', 'Làm sai quy định có thể bị huỷ visa.'],
      body: [
        ['p', 'Làm thêm giúp trang trải sinh hoạt, nhưng làm sai quy định là rủi ro lớn nhất với visa du học.'],
        ['ul', ['Hệ tiếng: thường được làm sau 6 tháng nhập học', 'Hệ chuyên ngành: số giờ nhiều hơn, tăng theo TOPIK', 'Kỳ nghỉ: được làm nhiều giờ hơn']],
        ['tip', 'Luôn ký hợp đồng lao động và giữ bản sao. Đây là căn cứ khi xin gia hạn visa.'],
      ],
    },
  },
  {
    slug: 'visa-d10-tim-viec-sau-tot-nghiep', category: 'guide', stages: [6], author: 'huy', daysAgo: 5, pop: 5,
    vi: {
      title: 'Visa D-10 tìm việc sau tốt nghiệp: điều kiện và cách tính điểm',
      summary: 'Sau khi tốt nghiệp, bạn có thể ở lại Hàn tìm việc với visa D-10. Bảng điểm và hồ sơ cần chuẩn bị.',
      quick: ['D-10 cho phép ở lại tìm việc tối đa 2 năm.', 'Xét theo thang điểm: bằng cấp, tuổi, TOPIK.', 'Nên chuẩn bị trước khi tốt nghiệp 3 tháng.'],
      body: [['p', 'Visa D-10 là cầu nối giữa du học và đi làm. Hồ sơ được chấm điểm theo nhiều tiêu chí.'], ['tip', 'TOPIK 5–6 cộng nhiều điểm nhất. Ôn thi trong năm cuối là đầu tư xứng đáng.']],
    },
  },
  /* ---------- Kinh nghiệm chung ---------- */
  {
    slug: 'hanh-trinh-cua-linh-tu-hai-phong-den-busan', category: 'story', stages: [], author: 'mai', daysAgo: 18, pop: 8,
    vi: {
      title: 'Từ Hải Phòng đến Busan: hành trình 2 năm của Linh',
      summary: 'Bắt đầu với TOPIK 1, Linh vừa học vừa làm và giờ đã vào chuyên ngành Quản trị khách sạn với học bổng 50%.',
      quick: ['Học hệ tiếng 1 năm trước khi vào chuyên ngành.', 'Làm thêm ở quán cà phê cuối tuần.', 'Nhận học bổng 50% nhờ TOPIK 4.'],
      body: [
        ['quote', 'Năm đầu khó nhất là nỗi nhớ nhà. Nhưng mỗi kỳ trôi qua, em thấy mình trưởng thành hơn. — Linh'],
        ['p', 'Linh sang Busan khi mới có TOPIK 1. Kỳ đầu, bạn gần như không dám nói chuyện với người bản xứ.'],
        ['p', 'Sau một năm học tiếng chăm chỉ và làm thêm cuối tuần, Linh đạt TOPIK 4 và được nhận vào chuyên ngành Quản trị khách sạn với học bổng 50%.'],
      ],
    },
  },
  {
    slug: 'nhung-sai-lam-pho-bien-khi-du-hoc-han', category: 'guide', stages: [], author: 'demo', daysAgo: 10, pop: 7,
    vi: {
      title: '9 sai lầm phổ biến khi tự làm hồ sơ du học Hàn',
      summary: 'Những lỗi NKO gặp nhiều nhất khi nhận hồ sơ học viên tự làm, và cách tránh chúng.',
      quick: ['Dịch thuật sai tên riêng là lỗi số 1.', 'Đừng chọn trường chỉ theo học phí rẻ.', 'Luôn giữ bản scan mọi giấy tờ.'],
      body: [['ol', ['Dịch sai tên riêng, ngày sinh', 'Gửi sổ tiết kiệm quá muộn', 'Chọn trường không phù hợp năng lực', 'Bỏ qua hạn nộp học bổng', 'Không chuẩn bị phỏng vấn']], ['tip', 'Scan mọi giấy tờ thành PDF và lưu trên điện thoại. Bạn sẽ cần chúng nhiều lần.']],
    },
  },
  /* ---------- workflow demo (CMS tabs) ---------- */
  {
    slug: 'ky-tuc-xa-hay-thue-phong-ngoai', category: 'cost', stages: [4], author: 'ha', daysAgo: 1, pop: 0, state: 'IN_REVIEW',
    vi: {
      title: 'Ở ký túc xá hay thuê phòng ngoài? So sánh chi phí và trải nghiệm',
      summary: 'Ưu nhược điểm của ký túc xá, one-room và goshiwon cho sinh viên năm đầu.',
      quick: ['Ký túc xá rẻ và an toàn cho năm đầu.', 'One-room cần tiền cọc lớn.', 'Goshiwon rẻ nhưng chật.'],
      body: [['p', 'Năm đầu, ký túc xá gần như luôn là lựa chọn tốt nhất: rẻ, gần lớp và dễ kết bạn.']],
    },
  },
  {
    slug: 'kinh-nghiem-thi-topik-lan-dau', category: 'guide', stages: [1, 5], author: 'huy', daysAgo: 2, pop: 0, state: 'RETURNED',
    vi: {
      title: 'Kinh nghiệm thi TOPIK lần đầu',
      summary: 'Cấu trúc đề, cách phân bổ thời gian và tài liệu ôn thi.',
      quick: ['TOPIK I gồm nghe và đọc.', 'TOPIK II có thêm viết.'],
      body: [['p', 'TOPIK là kỳ thi năng lực tiếng Hàn được hầu hết các trường sử dụng.']],
    },
  },
  {
    slug: 'mua-sim-va-mo-tai-khoan-ngan-hang', category: 'guide', stages: [4], author: 'demo', daysAgo: 0, pop: 0, state: 'DRAFT',
    vi: {
      title: 'Mua SIM và mở tài khoản ngân hàng ở Hàn',
      summary: 'Nên chọn nhà mạng nào, cần giấy tờ gì để mở tài khoản.',
      quick: [],
      body: [['p', 'Bản nháp — đang viết tiếp.']],
    },
  },
  {
    slug: 'lich-nhap-hoc-cac-ky-trong-nam', category: 'guide', stages: [1, 2], author: 'mai', daysAgo: 0, pop: 0, state: 'SCHEDULED',
    vi: {
      title: 'Lịch nhập học các kỳ trong năm và hạn nộp hồ sơ tương ứng',
      summary: 'Các trường Hàn có 4 kỳ nhập học hệ tiếng và 2 kỳ chuyên ngành. Hạn nộp của từng kỳ.',
      quick: ['Hệ tiếng: tháng 3, 6, 9, 12.', 'Chuyên ngành: tháng 3 và 9.', 'Nộp trước 3–4 tháng.'],
      body: [['p', 'Biết lịch nhập học giúp bạn lùi ngược ra thời gian chuẩn bị hồ sơ hợp lý.']],
    },
  },
];

/** Dossier status (seed order number, see steps/dossier-config.ts) → guide post slug. */
export const STATUS_GUIDE_POSTS: [number, string][] = [
  [1, 'bat-dau-du-hoc-han-tu-dau'],
  [2, 'checklist-ho-so-du-hoc-han'],
  [5, 'checklist-ho-so-du-hoc-han'],
  [13, 'phong-van-visa-d4-cau-hoi-thuong-gap'],
  [18, 'chung-minh-tai-chinh-du-hoc-han'],
  [21, 'len-chuyen-nganh-sau-he-tieng'],
  [22, 'nhap-canh-han-quoc-lan-dau'],
];
