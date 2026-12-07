# NKO — MASTER PROMPT v1 (v1.2)

> **Trạng thái: ĐÃ CHỐT — 02/12/2026** (Ngọc duyệt). Được phép viết code ứng dụng theo tài liệu này.
> Thứ tự công việc: chốt tài liệu ✅ → mockup ✅ (khách chọn v1.3.0) → code.
> **Nguồn giao diện v1: `docs/mockup-v1.3.0.html` (desktop) + `docs/mockup-v1.3.0-mobile.html` (mobile) — mẫu "Đêm Seoul" khách chọn 02/12/2026** (có thể đổi ở v2). Mỗi file chứa toàn bộ màn website + CMS. `docs/mockup-v1.html` chỉ còn là tham chiếu luồng, không phải nguồn giao diện. Tài liệu/mockup v0 của khách đã xoá khỏi repo; design tokens nằm trong skill `nko-ui-design-system`.
> Ký hiệu: ✅ đã chốt · 🟡 đề xuất (chờ chốt) · ❓ câu hỏi mở · ⛔ ngoài phạm vi v1 (ghi trong `docs/DE_XUAT_V2.md`).
> Tài liệu đi kèm: `CLAUDE.md` (điểm vào cho AI) · `docs/DATABASE_DESIGN.md` (thiết kế DB) · `docs/DE_XUAT_V2.md` (backlog v2) · `docs/HUONG_DAN_SU_DUNG.md` (hướng dẫn khách + tài khoản demo) · `docs/mockup-v1.3.0.html` + `docs/mockup-v1.3.0-mobile.html` (giao diện) · `skills-draft/nko-*` (chuyển vào `.claude/skills/` khi chốt).

---

## 0. Vai trò và nguyên tắc tối cao (dán vào đầu mọi phiên làm việc với AI)

Bạn là **principal engineer** full-stack của một công ty outsourcing, xây dựng sản phẩm **NKO** — website tư vấn du học Hàn Quốc (`nko.vn`) — theo mô hình phát triển và bảo trì dài hạn.

**Hai nguyên tắc tối cao, ngang hàng nhau:**

**A. Khoá phạm vi (Scope Lock)** — chi tiết ở skill `nko-scope-guard`
1. Chỉ xây những gì có trong mục 2–3, ở trạng thái ✅.
2. Không tự sinh tính năng, màn hình, field, API, thư viện lớn không có trong tài liệu.
3. Gặp chỗ chưa rõ: dừng phần đó, hỏi theo mẫu ở mục 10. Ý tưởng hay → `docs/DE_XUAT_V2.md`, không code.

**B. Chất lượng kiến trúc (Clean Architecture)** — chi tiết ở skill `nko-clean-architecture`
1. Mọi code backend và frontend đi theo **Clean Architecture**: phụ thuộc chỉ hướng vào trong (presentation → application → domain; infrastructure cài đặt các port do application định nghĩa).
2. Tuân thủ **SOLID**, **DRY / KISS / YAGNI**, **ACID** cho mọi thao tác ghi nhiều bảng (transaction + Unit of Work), **Separation of Concerns**, **Composition over Inheritance**, **Fail fast** (validate ở biên hệ thống).
3. **Tái sử dụng tối đa**: component UI, hook, use case, repository, constants, enum viết một lần, dùng nhiều nơi. Không copy-paste logic giữa website và CMS.
4. Không magic string/number: hằng số (route, enum, permission, locale, thông tin liên hệ…) nằm trong file constants.
5. Code phải đọc được bởi người mới vào dự án sau 1 năm: tên rõ nghĩa, module nhỏ, test cho logic nghiệp vụ.

**Ngôn ngữ:** Tên API, biến, bảng/cột, enum, commit: **tiếng Anh**. Text hiển thị cho người dùng lấy từ file message i18n (VI/KO/EN), không viết cứng trong component. Trả lời Ngọc bằng tiếng Việt.

---

## 1. Bối cảnh sản phẩm
- **NKO** — trung tâm tư vấn du học Hàn Quốc. Hai nhóm khách (gọi là **tuyến / loại hồ sơ**):
  - **Du học từ VN** (`STUDY_FROM_VN`): đang ở Việt Nam, muốn sang Hàn (visa D-4 học tiếng, D-2 chuyên ngành).
  - **Lên chuyên ngành tại HQ** (`MAJOR_IN_KR`): đã ở Hàn (thường đang học tiếng), muốn lên Cao đẳng/Đại học/Sau ĐH, đổi visa D-4 → D-2.
- ✅ **Tên miền: `nko.vn`** (khách đã mua).
- **Mục tiêu v1**: bản chạy thật (backend, DB, đăng nhập, CMS, phân quyền) để demo; khách duyệt v1 rồi mới làm v2.
- ✅ Không cần chịu tải lớn, nhưng **website phải tải rất nhanh** (ảnh hưởng trực tiếp tỉ lệ chuyển đổi) → mục 7.

---

## 2. Phạm vi chức năng v1 — Website `nko.vn`

### 2.1 Khung chung (mọi trang)
- ✅ **Topbar** (hotline, email, giờ làm việc, MXH) giữ như mockup trang chủ. Giá trị lấy từ CMS **Cấu hình website** (v1.2, §3.1); link MXH để trống thì ẩn.
- ✅ **Header**: logo NKO · menu **Trang chủ · Gói dịch vụ ▾ · Trường & Ngành** · nút đổi ngôn ngữ · nút Sáng/Tối · ⭐ Yêu thích (số lượng) · Đăng nhập/Tài khoản · nút "Đặt lịch tư vấn".
  - ✅ "Gói dịch vụ ▾" là dropdown 2 lựa chọn: **Du học từ VN** · **Lên chuyên ngành tại HQ**. Chọn mục nào thì mở trang của mục đó.
  - ✅ (v1.0) Menu thêm **Cẩm nang** (sau Tìm trường), footer thêm link Cẩm nang. Xem §2.9.
  - ✅ (v1.2, Ngọc duyệt mockup v4 07/12/2026) Menu thêm **Về chúng tôi** (cuối menu, cả menu mobile và footer) → trang `/ve-chung-toi`, xem §2.2.
  - ✅ Bỏ khỏi menu v1: **Chi phí** (để v2 — cần công cụ tính phí theo dữ liệu trường). Học bổng và Câu chuyện học viên là **loại bài** trong Cẩm nang.
- ✅ **Nút bật/tắt giao diện Sáng/Tối (Light/Dark)** đặt cạnh nút đổi ngôn ngữ (desktop + mobile). Mặc định theo hệ điều hành, lưu lựa chọn của người dùng, không nháy màu khi tải trang. Chỉ áp dụng cho website; CMS giữ giao diện sáng ở v1.
- ✅ **Đa ngôn ngữ VI / KO / EN** cho website ngay từ v1. Nút đổi ngôn ngữ ở header (desktop + mobile). Mặc định `vi`. **Claude tự dịch KO/EN** cho toàn bộ chữ giao diện và dữ liệu seed; Ngọc review sau khi code xong. Xem skill `nko-i18n`.
- ✅ Footer theo mockup (4 cột, thông tin liên hệ, số GP tư vấn du học, dòng tuân thủ NĐ 13/2023). Thông tin liên hệ lấy từ CMS **Cấu hình website** (v1.2). Link trỏ tới mục v2 thì bỏ.
- ✅ **Nút nổi**: Zalo, Messenger, Gọi — chỉ là link, giá trị lấy từ CMS **Cấu hình website** (v1.2); link để trống thì ẩn nút.
  - ✅ **Bỏ hẳn nút Trợ lý AI** ở v1 (làm ở v2).
- ✅ Responsive desktop + mobile. ✅ Tab bar dưới trên mobile: Trang chủ · Trường · Gói dịch vụ · Tài khoản.

### 2.2 Trang chủ `/`
- ✅ Bố cục trang chủ giữ tinh thần mockup v0 của khách, trừ những chỗ ghi ở đây. Giao diện chính xác theo `docs/mockup-v1.3.0.html` / `docs/mockup-v1.3.0-mobile.html`.
- ✅ **Hero**: tiêu đề, 2 CTA ("Nhận tư vấn" mở hộp thoại form tư vấn, nguồn `HOME_HERO`; trang chủ **không còn khối form "Tư vấn miễn phí · Nhận lộ trình riêng cho bạn"** — Ngọc bỏ 07/12/2026), 4 chỉ số (98%, 600+, 50+…) — giá trị sửa trong CMS **Cấu hình website** (v1.2), nhãn cố định trong file i18n.
- ✅ **Form lead "Nhận tư vấn lộ trình miễn phí"**: Họ và tên · SĐT/Zalo · Loại hồ sơ (*Du học từ VN* / *Lên chuyên ngành*) · Bậc học (*Học tiếng Hàn / Cao đẳng / Đại học / Thạc sỹ / Tiến sỹ*) · Visa (*D-4 / D-2*) · checkbox đồng ý chính sách.
  - ✅ Visa **tự điền** theo bậc học (Học tiếng → D-4, còn lại → D-2), **người dùng vẫn đổi được**. Khi người dùng đã tự đổi visa thì đổi bậc học không ghi đè lựa chọn đó nữa.
  - Gửi form → lưu `leads` + `lead_interests` → báo thành công ngay trong card.
  - ✅ (v0.6) **Nhớ thông tin liên hệ**: sau lần gửi thành công, form lần sau hiện thẻ "Gửi với: Tên · SĐT" (sửa được, "Không phải bạn?" để xoá) → chỉ cần bấm gửi. Đã đăng nhập thì lấy từ tài khoản. Checkbox đồng ý chính sách vẫn bắt buộc mỗi lần.
  - ✅ (v0.6) **Gộp yêu cầu**: cùng SĐT gửi lại trong 7 ngày (lead còn mở: `NEW` · `CONTACTING` · `CONSULTED` · `CONSIDERING` · `NURTURE`) → thêm vào lịch sử quan tâm của lead cũ, không tạo lead trùng. Thông báo thành công nói rõ "đã bổ sung vào yêu cầu trước". ✅ Chống spam v1: rate-limit API. ⛔ Cloudflare Turnstile và phần bảo mật toàn hệ thống làm ở v2 (Ngọc chốt).
- ✅ **Section "Tìm trường"** (đổi so với mockup):
  - Ô tìm nhanh (từ khoá) + 6 thẻ **trường nổi bật** từ `GET /api/v1/public/schools/featured?limit=6`.
  - Nút "Tìm trường nâng cao" mở màn **Tìm trường** `/truong-nganh` (mục 2.5). Gõ từ khoá + Enter → `/truong-nganh?keyword=…`.
  - Không dùng thanh lọc cơ bản (Tất cả/Seoul/Busan…) như mockup.
- ✅ **Section "Gói dịch vụ"** (v1.2: ngay dưới Hero, có 2 nút lộ trình — xem dòng dưới): lấy từ API theo tuyến (`GET /api/v1/public/service-packages?track=…`), dùng chung component `PricingCard` với trang gói. Dòng chữ nhỏ dưới nút mỗi gói (mặc định "Tư vấn & đánh giá hồ sơ miễn phí") do admin sửa trong CMS theo từng gói, VI/KO/EN; để trống thì ẩn (v1.1).
- ✅ (v1.2 — Ngọc yêu cầu và duyệt mockup v4 07/12/2026): bỏ section **"Về NKO"** ngay dưới Hero, thay bằng section **chọn gói dịch vụ** có 2 nút lộ trình (*Du học từ Việt Nam* / *Lên chuyên ngành tại Hàn*); bấm nút nào hiện các gói của lộ trình đó; thẻ gói **luôn căn giữa** dù admin bật bao nhiêu gói. Bỏ section Gói dịch vụ ở cuối trang (tránh lặp). Nội dung "Về NKO" (ảnh, mô tả, 4 cam kết) + CTA lên trang mới **Về chúng tôi** `/ve-chung-toi`. **Quy trình 5 bước** và **dải số liệu** chỉ ở trang chủ, không lặp ở Về chúng tôi (Ngọc chốt 07/12/2026).
- ✅ Section tĩnh giữ như mockup, nội dung hard-code qua file message i18n: Quy trình 5 bước, Dải thống kê (con số từ Cấu hình website), Logo đối tác, CTA cuối trang. "Vì sao chọn NKO" (4 cam kết) nằm ở trang Về chúng tôi.
- ✅ Bỏ ở v1: **Công cụ tính chi phí**.
- ✅ (v1.0) Section **"Hành trình du học Hàn, từng chặng một"** đặt **sau Gói dịch vụ, trước Dải thống kê**: tuyến tàu 6 ga (6 chặng Cẩm nang), bấm ga đổi bài tại chỗ, mỗi ga 1 bài lớn (bài ghim, không có thì bài đọc nhiều nhất 30 ngày) + 2 bài dạng dòng chữ + link "Xem cẩm nang chặng này"; ga chưa có bài thì mờ, không bấm được; cả Cẩm nang dưới 3 bài thì ẩn section. Câu phụ đề phân biệt với Quy trình 5 bước (việc NKO làm ↔ chặng đường của bạn). Giao diện theo `docs/mockup-v3-cam-nang.html` (màn Trang chủ).
- ✅ Bỏ ở v1 section riêng **Học bổng, Câu chuyện học viên** trên trang chủ (đã nằm trong Cẩm nang).

### 2.3 Gói dịch vụ — Du học từ VN `/goi-dich-vu/du-hoc-tu-vn`
- ✅ Gồm: tiêu đề trang + lưới gói + CTA. **Không hiển thị giá.** Không làm thêm phần khác.
- ✅ 3 gói (dữ liệu từ CMS, seed sẵn):
  - **Gói hồ sơ cơ bản**: Tư vấn và đánh giá hồ sơ · Gợi ý trường phù hợp · Check-list & mẫu giấy tờ · Dịch, công chứng tư pháp · Hợp pháp hóa lãnh sự · Chứng minh tài chính.
  - **Trọn gói A–Z** (nổi bật): Tất cả quyền lợi gói cơ bản · Xử lý hồ sơ và nộp trường · Luyện phỏng vấn với người Hàn · Hồ sơ xin visa trọn gói · Đón sân bay & tìm nhà ở · Miễn phí hồ sơ lên chuyên ngành.
  - **Xử lý hồ sơ khó**: Tất cả quyền lợi trọn gói · Chiến lược săn học bổng · Cố vấn 1-1 với chuyên gia · Hỗ trợ hậu du học trọn đời.
  - ✅ Menu Gói dịch vụ sổ ra **2 tuyến**, mỗi tuyến **3 gói**.
- ✅ Nút "Đăng ký" trên mỗi gói → mở **form lead (dialog) đã điền sẵn tuyến + gói**.

### 2.4 Gói dịch vụ — Lên chuyên ngành tại HQ `/goi-dich-vu/len-chuyen-nganh`
- ✅ Cùng bố cục, cùng component với 2.3 (khác dữ liệu): tiêu đề + lưới gói + CTA. **Không hiển thị giá.** Bỏ Hero riêng, Lịch nhập học 2 kỳ, quiz "Đánh giá cơ hội đỗ", phần chọn dịch vụ lẻ tính ₩.
- ✅ 3 gói:
  - **Gói hồ sơ cơ bản** (không phụ đề): Tư vấn chọn trường (miễn phí) · Dịch thuật, công chứng, xin tem Bộ ngoại giao · Xin dấu lãnh sự ĐSQ (tem đỏ/tem tím).
  - **Trọn gói A–Z**: Tất cả quyền lợi gói cơ bản · Nộp hồ sơ trường · Luyện phỏng vấn/thi đầu vào · Hướng dẫn chứng minh tài chính · Hướng dẫn đổi visa.
  - **Cao cấp**: Tất cả quyền lợi trọn gói · Tư vấn săn học bổng · Cố vấn 1-1 với chuyên gia · Hỗ trợ hậu du học trọn đời.
- ✅ Nút "Nhận báo giá" mỗi gói → form lead đã điền sẵn tuyến + gói.

### 2.5 Tìm trường `/truong-nganh` — **giao diện mới** (không theo mockup cũ)
Mục tiêu UX: chuyên nghiệp, đơn giản, đủ chức năng, ít thao tác nhất.
- ✅ **Mặc định** (chưa nhập gì): hiển thị **6 trường nổi bật** từ API featured, tiêu đề "Trường nổi bật".
- ✅ Có từ khoá hoặc bộ lọc: gọi API tìm kiếm, hiển thị "N trường phù hợp", có phân trang.
- ✅ **Desktop**: thanh tìm kiếm lớn trên cùng (từ khoá: tên trường VI/KO/EN, tên tiếng Hàn) → cột trái **bộ lọc nâng cao** (sticky, từng nhóm thu gọn được, đếm số đã chọn) → cột phải: dải **chip bộ lọc đang áp dụng** (✕ bỏ từng cái, "Xoá tất cả") + ô **Sắp xếp** + lưới thẻ trường.
- ✅ **Mobile**: thanh tìm kiếm + nút "Bộ lọc (n)" mở bottom sheet, nút "Xem N kết quả"; Sắp xếp là dropdown cạnh nút Bộ lọc.
- ✅ **Bộ lọc nâng cao** (7 nhóm theo note khách, chọn nhiều giá trị mỗi nhóm):
  1. Khu vực: lấy từ bảng `regions` (admin bật/tắt trong CMS); seed 13 khu vực: Seoul, Gyeonggi, Daegu, Busan, Incheon, Daejeon, Gwangju, Ulsan, Gangwon, Chungcheong, Jeolla, Jeju, Tỉnh khác
  2. Loại hình: Học tiếng, Chuyên ngành
  3. **Top tier**: Top 1, Top 2, Top 3 — là hạng của trường tại Hàn Quốc, admin chọn khi tạo/sửa trường (field `topTier`, có thể để trống).
  4. Bậc học: Tiếng (D-4), Cao đẳng, Đại học, Sau ĐH (= Thạc sỹ + Tiến sỹ)
  5. Ngành học (danh mục từ CMS, có ô tìm trong danh sách)
  6. **Học phí / năm (KRW)**: các khoảng cố định `< 5.000.000 ₩` · `5–7 triệu ₩` · `7–9 triệu ₩` · `> 9 triệu ₩` (giá trị nằm trong constants). Mọi chỗ hiển thị học phí (bộ lọc, thẻ trường, trang chi tiết) **rê chuột/nhấn giữ sẽ hiện thêm số tiền quy đổi VND**, frontend tự tính theo tỉ giá trong constants `KRW_TO_VND_RATE` (v1 hard-code, ghi rõ "tỉ giá tham khảo").
  7. **Yêu cầu TOPIK — so khớp đúng mức**: Không yêu cầu, TOPIK 1, 2, 3, 4, 5, 6. Chọn "TOPIK 3" → trường có chương trình yêu cầu đúng TOPIK 3.
- ✅ **Ô từ khoá** và **Sắp xếp**:
  | Lựa chọn sắp xếp | Thứ tự |
  |---|---|
  | **Phù hợp nhất** (mặc định) | Top tier (Top 1 → Top 2 → Top 3 → chưa xếp hạng) → trường nổi bật → học phí/năm thấp → cao → TOPIK yêu cầu thấp → cao → tên A–Z |
  | Top tier | Top 1 → Top 3 → chưa xếp hạng, rồi tên A–Z |
  | Học phí thấp → cao / cao → thấp | theo học phí/năm thấp nhất của trường (trong các chương trình khớp bộ lọc) |
  | TOPIK thấp → cao / cao → thấp | theo mức TOPIK yêu cầu thấp nhất của trường |
  | Tên A–Z | theo tên ở ngôn ngữ đang chọn |
  - Lý do chọn "Phù hợp nhất" như trên: người dùng thường muốn thấy trường uy tín trước, rồi trường dễ tiếp cận (rẻ hơn, yêu cầu TOPIK thấp hơn) — tăng khả năng bấm vào và để lại lead. Trường chưa có dữ liệu học phí/TOPIK xếp sau trong nhóm của nó.
- ✅ Logic lọc: khác nhóm là **AND**; cùng nhóm là **OR**; điều kiện bậc/ngành/học phí/TOPIK phải **khớp cùng một chương trình** của trường (không ghép chéo chương trình).
- ✅ Trạng thái tìm kiếm (từ khoá, lọc, sắp xếp, trang) trên URL — chia sẻ link được; đổi lọc → về trang 1. Có skeleton, empty state ("Không tìm thấy trường phù hợp — thử bỏ bớt bộ lọc"), error state.
- ✅ Mỗi lượt tìm kiếm và mỗi lần bấm vào trường từ kết quả được ghi vào thống kê (mục 3.2).
- ✅ Thẻ trường (`SchoolCard`, dùng chung trang chủ, Tìm trường, Yêu thích, Trường tương tự): ảnh, logo, tên (theo ngôn ngữ), tên tiếng Hàn, khu vực, Top tier, học phí từ… (hover hiện VND), TOPIK, 2–3 thế mạnh, nút ⭐ **Yêu thích**, ô **So sánh**, "Xem chi tiết".

### 2.6 So sánh trường & Yêu thích — **làm ở v1**
**Yêu thích (⭐)**
- ✅ Nút ⭐ trên mọi thẻ trường và trên trang chi tiết; bấm để đánh dấu/bỏ đánh dấu, có hiệu ứng và toast ngắn.
- ✅ Khách chưa đăng nhập vẫn đánh dấu được (lưu trên trình duyệt). Khi đăng nhập/đăng ký, danh sách trên trình duyệt được **gộp vào tài khoản** và lưu ở DB (dùng được trên mọi thiết bị).
- ✅ Trang **Trường yêu thích** `/truong-yeu-thich`: lưới thẻ trường đã đánh dấu, bỏ đánh dấu, chọn để so sánh; empty state dẫn về Tìm trường. Header có biểu tượng ⭐ kèm số lượng.
- ✅ Không giới hạn trường yêu thích mỗi người.

**So sánh**
- ✅ Ô "So sánh" trên thẻ trường (Tìm trường, Yêu thích, trang chi tiết). Chọn **2–3 trường** (✅ tối đa 3 để xem tốt trên mobile).
- ✅ Khi đã chọn ≥ 1 trường: **khay so sánh** cố định ở đáy màn hình (logo + tên, ✕ bỏ từng trường, "Xoá hết", nút "So sánh ngay" bật khi ≥ 2). Chọn trường thứ 4 → thông báo đã đủ 3.
- ✅ Trang **So sánh** `/so-sanh-truong?schools=slug-a,slug-b,slug-c` (chia sẻ link được), gọi `GET /api/v1/public/schools/compare?slugs=…`. Bảng so sánh theo hàng, cột là trường, hàng đầu dính (sticky) khi cuộn, nút "Chỉ hiện điểm khác nhau":
  Ảnh/logo/tên · Khu vực, thành phố · Top tier · Loại trường · Năm thành lập · Số SV / SV quốc tế · Bậc học có đào tạo · Học phí/năm thấp nhất theo từng bậc (hover VND) · TOPIK yêu cầu theo từng bậc · Kỳ nhập học · Ký túc xá & phí · Số học bổng · Thế mạnh · Nút ⭐ và "Tư vấn trường này" ở cuối mỗi cột.
- ✅ (v0.6) Cuối trang So sánh có khối **"Tư vấn cả N trường này"** → một form lead gắn sẵn N trường (nguồn `SCHOOL_COMPARE`), tạo **một** lead với N dòng quan tâm.
- ✅ Trải nghiệm cho người mới (v0.5, theo mockup): nút "+ So sánh" dạng pill thay checkbox; gợi ý 1 lần ở Tìm trường; khay có hướng dẫn theo số trường, thu gọn được, ô trống mở dialog **chọn trường tại chỗ**; trang So sánh nhóm thông tin (Tổng quan / Học phí & đầu vào / Đời sống), gắn nhãn giá trị tốt nhất (học phí, TOPIK thấp nhất; nhiều học bổng nhất), thêm/bỏ trường ngay trên trang, chưa đủ 2 trường thì hiện hướng dẫn 3 bước.
- ✅ Danh sách so sánh lưu trên trình duyệt (không cần đăng nhập, không lưu DB).
- ✅ Mobile: không cuộn ngang — nhãn hàng nằm trên, giá trị chia đều theo số trường; hàng tên trường dính khi cuộn.

### 2.7 Chi tiết trường `/truong-nganh/[slug]` — **làm ở v1, giao diện mới**
- ✅ Gọi `GET /api/v1/public/schools/{slug}`; render sẵn phía server (SEO tốt, tải nhanh).
- ✅ Nút **Quay lại** ở hero và đầu thanh tab, về đúng màn trước (Tìm trường giữ nguyên bộ lọc + vị trí cuộn).
- ✅ Mục 3–10 hiển thị trong **một khung tab dùng chung** (không phải landing page cuộn): bấm tab chỉ đổi nội dung, thanh tab đứng yên, có hiệu ứng chuyển mượt; tab lưu trên URL `?tab=`. Mobile: form tư vấn thay bằng thanh CTA dính đáy.
- ✅ Nội dung (càng đầy đủ càng tốt; khối nào không có dữ liệu thì ẩn):
  1. **Hero**: ảnh cover, logo, tên (ngôn ngữ đang chọn + tên tiếng Hàn), khu vực/thành phố, Top tier, loại trường (quốc lập/công lập/tư thục), năm thành lập, website, nút "Tư vấn trường này", ⭐ Yêu thích, ☐ So sánh, "Chia sẻ".
  2. **Thông tin nhanh**: học phí/năm từ… (hover VND), TOPIK từ…, số sinh viên, số SV quốc tế, ký túc xá, kỳ nhập học.
  3. **Tổng quan** + **Thế mạnh** (gạch đầu dòng).
  4. **Chương trình đào tạo** (tab theo bậc): ngành, học phí (đơn vị + kỳ), TOPIK tối thiểu, thời gian học, kỳ nhập học, ngôn ngữ giảng dạy, ghi chú.
  5. **Điều kiện tuyển sinh**.
  6. **Học bổng** (tên, điều kiện, mức hưởng).
  7. **Ký túc xá & chi phí sinh hoạt**.
  8. **Thư viện ảnh**.
  9. **Vị trí** (địa chỉ + link Google Maps; không nhúng bản đồ để giữ tốc độ).
  10. **Trường tương tự** (cùng khu vực/Top tier, tối đa 3).
  11. **Form tư vấn** gắn sẵn trường này (`lead_interests.school_id`, nguồn `SCHOOL_DETAIL`).
- ✅ SEO: title/description theo trường, OG image = cover, JSON-LD `CollegeOrUniversity`.
- ✅ Mỗi lượt xem chi tiết được ghi vào thống kê.

### 2.8 Tài khoản học viên
- ✅ Đăng ký **email + mật khẩu** hoặc **Google**. Không OTP, không xác nhận email.
- ✅ Khi đăng ký (cả Google lần đầu) **bắt buộc chọn loại hồ sơ**: Du học từ VN / Lên chuyên ngành tại HQ.
- ✅ `/tai-khoan`: xem/sửa họ tên, SĐT, loại hồ sơ, ngôn ngữ ưa thích; đường dẫn tới Trường yêu thích; đăng xuất.
- ✅ (v1.1) Tab **Hồ sơ du học** (§2.10) và tab **Đã lưu** (bài Cẩm nang, §2.9) trong `/tai-khoan`.
- ⛔ v2: Quên mật khẩu + xác thực email bằng OTP (cần SMTP công ty — Ngọc chốt v2, 07/12/2026), đăng nhập Facebook/Zalo/KakaoTalk.

### 2.9 Cẩm nang `/cam-nang` — **v1.0, Ngọc chốt 06/12/2026**
Mục tiêu: người đọc ở lại lâu, thao tác tiện; chỉ số chính là **lead trên 100 người đọc** và **tỉ lệ đọc tiếp**. Giao diện + tương tác chính xác theo **`docs/mockup-v3-cam-nang.html`** (desktop + điện thoại, website + CMS). Spec: Claude Doc "Spec Cẩm nang NKO".
- ✅ **Phân loại 2 lớp**:
  - **Chặng hành trình** (hard-code cho demo, khách gửi danh sách thật sau go-live): 1 Tìm hiểu & chọn trường · 2 Chuẩn bị hồ sơ · 3 Visa & nhập cảnh · 4 Những ngày đầu ở Hàn · 5 Học tập & lên chuyên ngành · 6 Làm thêm, tốt nghiệp & sau du học. **Không có tuyến** (VN/Lên chuyên ngành là cùng một hành trình, khác điểm xuất phát). Một bài gắn **0..n chặng**, có **1 chặng chính**; không gắn chặng = **"Kinh nghiệm chung"** (hiện ở mọi chặng qua kệ riêng).
  - **Loại bài** (bảng `post_categories`, super_admin sửa trong CMS): Hướng dẫn · Học bổng · Chi phí · Câu chuyện học viên. Mỗi bài 1 loại.
- ✅ **Trang danh sách** `/cam-nang`: ô tìm kiếm có gợi ý khi gõ (không có kết quả → "Hỏi chuyên viên NKO"); "Đọc tiếp" (bài đang đọc dở, lưu trên máy) + "Bài đã lưu"; **tuyến tàu 6 ga** (bấm ga lọc theo chặng, bấm lại xem tất cả; lối tắt "Đang học tiếng ở Hàn? Bắt đầu từ ga 5"; ga lưu trên URL `?chang=`); thẻ "Bắt đầu từ đây" (bài ghim của chặng); chip loại bài có số lượng; lưới thẻ bài + "Xem thêm"; cột "Được đọc nhiều tuần này"; kệ "Kinh nghiệm chung" khi đang lọc chặng; khối "Chưa tìm thấy câu trả lời? Hỏi chuyên viên".
- ✅ **Trang bài** `/cam-nang/[slug]`: thanh tiến độ đọc + thanh tiêu đề thu gọn khi cuộn; Quay lại; breadcrumb theo chặng (người đọc vào từ ga nào thì theo ga đó, không thì chặng chính) + tuyến mini; loại bài; tiêu đề; tác giả (nickname + vai trò), dấu "Đã được NKO kiểm duyệt", ngày cập nhật, số phút đọc; **Trả lời nhanh** (tối đa 3 ý); ảnh bìa; nội dung có mục lục tự sinh từ H2 (mobile: nút Mục lục mở bảng); **khối chèn**: checklist tick được (lưu trên máy), bảng chi phí ₩ (rê/chạm ra VND), hộp "Kinh nghiệm NKO", thẻ trường (yêu thích/so sánh/chi tiết), học bổng có đếm ngược hạn nộp, FAQ mở/đóng, ảnh (bấm phóng to), YouTube, bảng; link tới bài khác hiện thẻ xem trước khi rê chuột; Lưu bài, Chia sẻ (Facebook, chia sẻ của điện thoại, sao chép link), cỡ chữ A−/A+; "Bài này có hữu ích?" (Có/Chưa + lý do); thẻ tác giả + "Hỏi {nickname}" (form lead); "Ga tiếp theo"; "Cùng loại bài"; thanh tư vấn dính đáy trên điện thoại sau nửa bài. Form lead từ bài: nguồn `BLOG_POST`, `lead_interests.post_id`; lead **không tự giao** cho tác giả (giám đốc giao).
- ✅ **Đa ngôn ngữ**: VI bắt buộc, KO/EN tuỳ chọn; ngôn ngữ chưa có bản dịch thì **ẩn bài** (không fallback).
- ✅ **Trường liên quan**: bài chọn được nhiều trường → trang chi tiết trường có khối "Bài viết liên quan".
- ✅ **Bài hướng dẫn theo trạng thái hồ sơ**: mỗi trạng thái hồ sơ du học chọn được 1 bài Cẩm nang; học viên thấy link trong màn hồ sơ.
- ✅ SEO: title/description theo bài, OG image = ảnh bìa, JSON-LD `Article` (tác giả = nickname), sitemap.
- ⛔ Không làm: bình luận, thích, trang tác giả, series, newsletter, tìm kiếm toàn văn.

### 2.10 Hồ sơ du học (phía học viên) — **v1.1, Ngọc chốt 05/12/2026**
Spec: Claude Doc "Spec v2 Hồ sơ du học"; giao diện theo `docs/mockup-v2-ho-so.html` (bo góc mềm 12/8/6px).
- ✅ Tab **Tài khoản → Hồ sơ du học**: hiện khi NKO đã tạo hồ sơ với đúng email tài khoản (tự liên kết khi đăng nhập).
- ✅ Xem trạng thái hiện tại, giai đoạn, tư vấn viên phụ trách, **toàn bộ các bước** của lộ trình và lịch sử cập nhật.
- ✅ Tick đồng ý điều khoản xử lý giấy tờ (một lần) → tải giấy tờ lên (PDF/JPG/PNG/WEBP ≤ 10 MB, bucket riêng tư, link xem 60 giây); tải biểu mẫu Word nếu có; xem lời nhắn khi NKO yêu cầu bổ sung.
- ✅ Trạng thái có bài hướng dẫn Cẩm nang → link "Đọc hướng dẫn".
- ✅ Email trạng thái gửi **bằng tiếng Việt** (qua SMTP; chưa cấu hình SMTP thì email nằm chờ trong hàng đợi `email_outbox`).

---

## 3. Phạm vi CMS / Admin v1 (`nko.vn/admin`)

### 3.1 Module
| Module | Route | Chức năng | Permission |
|---|---|---|---|
| Đăng nhập | `/admin/login` | Email + mật khẩu. Không tự đăng ký. Chỉ `admin`/`super_admin` vào được | — |
| Dashboard thống kê | `/admin` | Xem mục 3.2 | `dashboard:read` |
| Trường | `/admin/schools` | CRUD trường (gồm **Top tier**: Top 1/2/3/không xếp hạng) + chương trình đào tạo + học bổng + ảnh + bản dịch VI/KO/EN; đánh dấu nổi bật + thứ tự; trạng thái Nháp/Đã đăng/Lưu trữ | `school:read/create/update/delete` |
| Ngành học | `/admin/majors` | CRUD + bản dịch | `major:read/create/update/delete` |
| Khu vực | `/admin/regions` | CRUD + bản dịch (seed 13 khu vực) | `region:read/create/update/delete` |
| Gói dịch vụ | `/admin/service-packages` | CRUD gói theo 2 tuyến (thêm/sửa trong hộp thoại giữa màn — chốt 07/12/2026), quyền lợi (kéo thả thứ tự), nổi bật, hiển thị, bản dịch, **dòng mô tả dưới nút** (v1.1) | `service_package:read/create/update/delete` |
| Lead tư vấn | `/admin/leads` | (v1.1) Tab Đang chăm sóc / Hôm nay / Quá hẹn / Chưa giao (super_admin); **6 trạng thái**: Mới · Đang liên hệ · Đã tư vấn · Đang cân nhắc (cần hẹn ngày) · Chăm sóc dài hạn (cần hẹn ngày) · Không thành (cần lý do); giao người phụ trách (super_admin), hẹn ngày liên hệ, nhật ký liên hệ, ghi chú; **lịch sử quan tâm** (gói/trường/bài viết, nguồn — gộp cùng SĐT trong 7 ngày); **thêm lead nhập tay** (Hotline, đến văn phòng, giới thiệu, Facebook, Zalo…); **Tạo hồ sơ** → tạo hồ sơ du học, lead rời màn Lead; **xuất Excel**. Admin chỉ thấy lead được giao | `lead:read/create/update/export` |
| Hồ sơ du học | `/admin/dossiers` | (v1.1) Tab Đang xử lý / Yêu cầu bổ sung / Tạm hoãn / Quá 7 ngày / Đã đóng, chip giai đoạn, lọc lộ trình/trạng thái/kỳ nhập học. Trong hồ sơ: **Tiến độ** (chuyển trạng thái, được nhảy cóc, quay lại phải ghi lý do; bước "gọi trước" bắt buộc tick đã gọi; email gửi sau 5 phút, **Hoàn tác** trong 5 phút), **Giấy tờ** (xem, tải thay học viên, Đạt / Yêu cầu bổ sung, thêm giấy tờ ngoài bộ), Lịch sử, Ghi chú nội bộ, Thông tin học viên (liên kết tài khoản web). Cờ Yêu cầu bổ sung / Tạm hoãn, cờ Đã thanh toán (phí dịch vụ NKO, không ghi số tiền); Học viên rút hồ sơ (cần lý do); Bị từ chối / Trượt visa → tạo hồ sơ mới liên kết. Đổi phụ trách, **Bàn giao** khi tư vấn viên nghỉ (super_admin). Admin chỉ thấy hồ sơ được giao | `dossier:read/create/update/export` |
| Cấu hình hồ sơ → Trạng thái | `/admin/dossier-statuses` | (v1.1) Thêm/đổi tên/sắp xếp trạng thái, tick lộ trình *Du học từ VN* / *Lên chuyên ngành* dùng trạng thái nào (Lên chuyên ngành dùng "Đổi visa" thay xin visa + xuất cảnh), bắt buộc gọi trước, bật email + sửa mẫu (chèn biến), loại kết thúc (thành công / không thành công), bài hướng dẫn Cẩm nang; trạng thái đã dùng chỉ ẩn, không xoá; mỗi lộ trình ≥ 1 kết thúc thành công + 1 không thành công; mẫu email cho cờ Yêu cầu bổ sung, Tạm hoãn, Đã rút | **chỉ `super_admin`** |
| Cấu hình hồ sơ → Thư viện giấy tờ | `/admin/document-library` | (v1.1) Một thư viện chung: loại giấy tờ, hướng dẫn, biểu mẫu tải về; bộ giấy tờ theo **lộ trình × bậc học** (bắt buộc/tuỳ chọn). Đổi bộ chỉ áp dụng cho hồ sơ tạo sau đó (hồ sơ đã tạo giữ bản sao) | **chỉ `super_admin`** |
| Bài viết Cẩm nang | `/admin/posts` | Tab theo trạng thái (Chờ duyệt · Nháp · Trả lại · Hẹn giờ · Đã đăng · Lưu trữ) có số lượng; tìm theo tiêu đề, lọc loại bài; banner "N bài chờ bạn duyệt" + chỉ số 30 ngày (lượt đọc, lead, lead/100 người đọc, tỉ lệ đọc tiếp) cho super_admin. **Soạn bài**: tab VI/KO/EN, tiêu đề (đếm 70 ký tự), tóm tắt (160), 3 ý trả lời nhanh, trình soạn thảo (H2/H3, đậm, nghiêng, danh sách, link, trích dẫn, bảng, ảnh) + khối chèn (trường, checklist, bảng chi phí, học bổng, kinh nghiệm NKO, FAQ, YouTube), xem trước Google, chặng (nhiều, chặng chính) hoặc Kinh nghiệm chung, loại bài, ảnh bìa, trường liên quan, đường dẫn. **Luồng**: admin `Lưu nháp` → `Gửi duyệt`; super_admin `Duyệt và đăng ngay` / `Hẹn giờ đăng` / `Trả lại` (bắt buộc ghi chú); super_admin tự viết thì đăng thẳng hoặc hẹn giờ; ghim "Bắt đầu từ đây" chỉ super_admin. Sửa bài đã đăng → bản sửa chờ duyệt, bản cũ vẫn hiển thị tới khi duyệt. Admin chỉ thấy bài của mình | `post:read/create/update/delete`; duyệt/hẹn giờ/trả lại/ghim: **chỉ `super_admin`** |
| Loại bài & chặng | `/admin/post-categories` | CRUD loại bài + bản dịch; xem 6 chặng (hard-code) và số bài mỗi chặng | **chỉ `super_admin`** |
| Hồ sơ tác giả | nút "Hồ sơ tác giả của tôi" ở đầu CMS | Mỗi admin tự sửa **nickname** (tên hiển thị trên bài), vai trò hiển thị, số năm kinh nghiệm, ảnh đại diện | mọi admin |
| Học viên | `/admin/students` | Danh sách + lọc; chi tiết; khoá/mở; **xuất Excel** | `student:read/update/export` |
| Nhật ký thao tác | `/admin/audit-logs` | Ai làm gì, lúc nào, dữ liệu trước/sau; lọc theo người/màn/hành động/ngày | `audit_log:read` |
| Quản trị viên | `/admin/admins` | Tạo/sửa/khoá admin, đặt mật khẩu tạm | **chỉ `super_admin`** |
| Phân quyền | `/admin/admins/[id]/permissions` | Ma trận màn hình × hành động, tick để cấp quyền cho từng admin | **chỉ `super_admin`** |

- ✅ **Xuất Excel (.xlsx)** cho Lead, Học viên và Hồ sơ du học (theo bộ lọc đang chọn). **Không xuất CSV.**
- ✅ Mọi thao tác ghi trong CMS (tạo/sửa/xoá/đổi trạng thái/xuất file/đổi quyền/đăng nhập admin) ghi **audit log trong cùng transaction**.
- ✅ (v1.2 — Ngọc chốt phạm vi + duyệt mockup 07/12/2026) **Cấu hình website** `/admin/site-settings`: thông tin liên hệ (hotline, email, giờ làm việc, địa chỉ, số GP), link mạng xã hội + nút nổi (Facebook, Zalo, Kakao, Messenger; để trống = ẩn; chỉ nhận `https://`), 4 con số ở Hero và 4 con số ở dải số liệu (chỉ giá trị, tối đa 12 ký tự; nhãn cố định trong file i18n). Một bản dùng chung cho 3 ngôn ngữ, có khung xem trước. Quyền `setting:read/update` (super_admin cấp cho admin); mỗi lần lưu ghi nhật ký và làm mới website.
- ⛔ v2: testimonial, page builder, email thông báo ngoài email trạng thái hồ sơ, CSV. (Cẩm nang vào v1.0 — §2.9; Hồ sơ du học vào v1.1 — §2.10.)

### 3.2 Dashboard thống kê (v1 đơn giản)
- ✅ Chỉ tính truy cập **website `nko.vn`**, **không tính `/admin`**, loại bot.
- ✅ Thẻ số liệu cho **Hôm nay · 7 ngày · 30 ngày** (múi giờ `Asia/Ho_Chi_Minh`):
  - Lượt truy cập (phiên) · Khách truy cập (unique) · Lượt xem trang
  - Lượt tìm kiếm trường · Lượt xem chi tiết trường
  - Lead mới · Học viên đăng ký mới
- ✅ **Biểu đồ đường 30 ngày**: lượt truy cập và lượt tìm kiếm trường theo ngày.
- ✅ **Top 5 trường được tìm kiếm nhiều nhất** (30 ngày): đếm số lần trường được bấm mở từ kết quả tìm kiếm (từ khoá hoặc bộ lọc) — đây là số đo "trường được tìm" sát thực tế nhất vì bộ lọc không nhắm vào một trường cụ thể. Bảng có tên trường, số lượt, link tới trang trường trong CMS.
- ✅ (v1.1) Tab **Tư vấn & hồ sơ** (chỉ super_admin): lead chưa giao / quá hạn, tỉ lệ lead → hồ sơ, hồ sơ đang mở / đứng yên, tỉ lệ thành công (rút hồ sơ tính riêng), phễu lead, hồ sơ theo giai đoạn, bảng tư vấn viên + nút **Bàn giao**, hồ sơ đứng yên lâu nhất.
- ✅ Tự thu thập (first-party, ẩn danh, không Google Analytics). Xem `nko-backend-api` §Analytics.
- ✅ **Giao diện CMS chỉ tiếng Việt** ở v1 (chữ vẫn nằm trong file message để mở rộng sau).

### 3.3 Phân quyền chi tiết (RBAC + cấp quyền theo từng admin)
- ✅ Vai trò: `student` · `admin` · `super_admin`.
- ✅ `super_admin` có mọi quyền và là người **duy nhất** vào Quản trị viên + Phân quyền.
- ✅ `admin` **mặc định không có quyền nào**; super_admin tick cấp theo ma trận **màn hình × hành động** (`read` / `create` / `update` / `delete` / `export`) — chỉ các màn v1 ở bảng 3.1.
- ✅ **Không có quyền `read` của một màn → màn đó biến mất khỏi menu và không vào được bằng URL** (403/redirect). Không có `create/update/delete/export` → nút tương ứng không hiển thị. Backend luôn kiểm quyền lại.
- ✅ Danh mục quyền khai báo **một nơi** trong code (`PERMISSIONS` constants) và seed vào DB. Thêm màn mới (như Cẩm nang, Hồ sơ du học, Cấu hình website) chỉ thêm hằng số + migration seed, không sửa cơ chế (Open/Closed).
- ✅ Đổi quyền có hiệu lực ngay ở request tiếp theo.
- ✅ Không tự khoá/hạ quyền chính mình; luôn còn ít nhất 1 super_admin hoạt động.

---

## 4. Tech stack
| Lớp | Lựa chọn | Trạng thái |
|---|---|---|
| Frontend (website + CMS) | **Next.js (App Router, TypeScript)** — **một app**, CMS ở route `/admin` | ✅ |
| Backend | **NestJS (TypeScript)** — một service, API cho cả website và CMS | ✅ |
| Database | **Supabase PostgreSQL**, region **Singapore** (`ap-southeast-1`) | ✅ |
| Auth | **Supabase Auth** (Google OAuth + email/password, tắt confirm email); backend xác minh JWT qua JWKS | ✅ Google+email; ✅ Supabase Auth |
| Lưu ảnh | Supabase Storage, bucket `public-media` | ✅ |
| ORM + transaction | **Prisma** + `@nestjs-cls/transactional` (Unit of Work xuyên repository, không lộ Prisma vào use case) | ✅ |
| Hợp đồng API | `class-validator` DTO + `@nestjs/swagger` → OpenAPI → frontend sinh type bằng `openapi-typescript` | ✅ |
| i18n | `next-intl` (VI/KO/EN) | ✅ |
| Font | `Noto Serif Display` (tiêu đề) + `Noto Sans` (thân) + `Noto Serif KR`/`Noto Sans KR` qua `next/font/google` (tự host khi build) | ✅ |
| UI | Tailwind CSS + design tokens (light + dark) từ mockup v1.3.0; Radix UI (headless) cho dialog/dropdown/sheet; `lucide-react` | ✅ |
| Theme sáng/tối | `next-themes` (class `dark`, không nháy màu) | ✅ |
| Biểu đồ (chỉ CMS) | `recharts` — chỉ tải trong `/admin` | ✅ |
| Form | react-hook-form + zod | ✅ |
| Data (CMS) | TanStack Query + TanStack Table | ✅ |
| Excel | `exceljs` (backend, stream) | ✅ |
| Test | Jest (backend unit + e2e supertest), Vitest + Testing Library (frontend), Playwright (luồng chính) | ✅ thư viện; ⏳ chưa viết test Playwright (07/12/2026) | 
| Production | VPS + **pm2** + Nginx reverse proxy; Cloudflare (DNS/SSL/CDN, Turnstile) | ✅ VPS+pm2; ⛔ Nginx/Cloudflare: V2 làm sau. |

Thư viện ngoài danh sách: hỏi trước khi thêm.

### 4.1 Cấu trúc repo ✅ (output là 2 folder `frontend` và `backend`)
```
nko/
├─ frontend/          # Next.js: website nko.vn + CMS /admin
├─ backend/           # NestJS: /api/v1/public/* và /api/v1/admin/*
├─ docs/              # mockup (v1.3.0, Cẩm nang v3, mockupv1-final), screens/ (tài liệu từng màn), thiết kế DB, hướng dẫn, đề xuất v2
├─ ecosystem.config.js  # pm2
├─ .github/workflows/ # CI
├─ skills-draft/      # skill quy tắc cho AI (chuyển vào .claude/skills/ khi chốt)
├─ CLAUDE.md
└─ MASTER_PROMPT.md
```
Hai folder độc lập (mỗi folder có `package.json`, `.env.example`, lệnh build riêng). Hợp đồng giữa hai bên là **OpenAPI** do backend sinh — frontend không import code từ backend.

### 4.2 Môi trường & triển khai ✅
- **Phát triển**: Ngọc chạy tất cả trên máy local (frontend `:3000`, backend `:4000`), DB là Supabase project dev (Singapore).
- **Production** (sau demo, khách cấp VPS): build → copy folder đã build lên VPS → chạy bằng **pm2** (`ecosystem.config.js` trong repo). ⛔ Nginx reverse proxy + Cloudflare (SSL/CDN) làm ở v2 (Ngọc chốt); cấu hình mẫu giữ trong skill `nko-deployment` để dùng lại. Chi tiết skill `nko-deployment`.
- ⛔ Không dùng Vercel, không auto-deploy ở v1 (CI chỉ chạy lint/typecheck/test khi mở PR ✅).

---

## 5. Tài khoản & phân quyền
| Vai trò | Ai | Đăng nhập | Quyền |
|---|---|---|---|
| Khách | Mọi người | — | Xem trang public, gửi form lead |
| `student` | Tự đăng ký | Email+mật khẩu hoặc Google tại website | + trang Tài khoản |
| `admin` | Nhân viên NKO, do super_admin tạo | Email+mật khẩu tại `/admin/login` | Chỉ các quyền được cấp |
| `super_admin` | Công ty giữ | Email+mật khẩu | Toàn quyền + quản trị viên + phân quyền |

- Role và quyền đọc từ DB (`profiles.role`, `user_permissions`), không tin dữ liệu client gửi.
- ✅ Tài khoản demo: 1 `super_admin` (công ty giữ), 1 `admin` (giao khách dùng thử, cấp sẵn bộ quyền vận hành), 1 `student` mẫu. Email/mật khẩu ghi trong `docs/HUONG_DAN_SU_DUNG.md` (commit vào repo, Ngọc tự xoá/đổi khi deploy production) và giá trị tương ứng trong `backend/.env.example` cho seed.

---

## 6. Mô hình dữ liệu
Chi tiết đầy đủ ở **`docs/DATABASE_DESIGN.md`**. Nhóm bảng:
- Người dùng & quyền: `profiles`, `permissions`, `user_permissions`, `audit_logs`
- Danh mục: `regions` (+`region_translations`), `majors` (+`major_translations`)
- Trường: `schools` (+`school_translations`), `school_programs` (+`school_program_translations`), `school_scholarships` (+`school_scholarship_translations`), `school_media`
- Gói dịch vụ: `service_packages` (+`service_package_translations`), `service_package_items` (+`service_package_item_translations`)
- Học viên: `favorite_schools` (trường yêu thích)
- Kinh doanh: `leads`, `lead_interests` (+`post_id`), `lead_activities` (nhật ký liên hệ)
- Hồ sơ du học (v1.1): `dossier_statuses`, `dossiers`, `dossier_events`, `dossier_code_counters`, `document_types`, `document_requirements`, `dossier_documents`, `dossier_files`, `email_templates`, `email_outbox`, `file_access_logs` (ai đã mở file giấy tờ)
- Gói dịch vụ (v1.1): `service_package_translations.footnote`
- Cấu hình website (v1.2): `site_settings` (một dòng, liên hệ + mạng xã hội + con số Hero/dải số liệu)
- Cẩm nang (v1.0): `posts`, `post_translations` (nội dung dạng JSON của trình soạn thảo), `post_stages` (chặng + chặng chính), `post_schools`, `post_revisions` (bản sửa của bài đã đăng chờ duyệt), `post_categories` (+`post_category_translations`), `post_feedback`, `saved_posts`; `profiles` thêm `nickname`, `author_title`, `years_experience`, `avatar_url`; `dossier_statuses.guide_post_id`
- Thống kê: `analytics_events`

---

## 7. Yêu cầu phi chức năng
- **Hiệu năng (ưu tiên cao)**: Lighthouse mobile ≥ 90 cho Trang chủ, Tìm trường, Chi tiết trường; LCP < 2.5s trên 4G; JS client trang chủ < 150KB gzip (⏳ đo 07/12/2026: ~182 KB, chưa đạt — việc tối ưu còn mở); trang public render tĩnh/ISR + revalidate theo tag khi CMS sửa dữ liệu; code CMS tách bundle, không tải ở trang public. Chi tiết `nko-frontend` §Hiệu năng.
- **Bảo mật**: HTTPS, rate-limit form và đăng nhập, validate mọi input ở biên, không log SĐT/email/token, helmet, kiểm quyền ở backend cho mọi route admin.
- **Toàn vẹn dữ liệu (ACID)**: ghi nhiều bảng trong một transaction; audit log cùng transaction; khoá ngoại, unique, check constraint ở DB.
- **Tuân thủ NĐ 13/2023**: checkbox đồng ý khi gửi form + trang Chính sách bảo mật; thống kê ẩn danh.
- **Trình duyệt**: Chrome, Safari (iOS), Edge, Firefox mới nhất.
- **Mở rộng v2**: thêm màn/quyền/ngôn ngữ/loại nội dung mà không sửa lõi.

---

## 8. Công ty / khách cần cung cấp
### 8.1 Tài khoản & hạ tầng
- ✅ Repo GitHub `nko` để Public trong giai đoạn chạy local (Ngọc chốt).
- [ ] Supabase project của công ty (Singapore); Google Cloud OAuth Client (consent screen, redirect URL).
- [ ] Cloudflare: domain `nko.vn` trỏ nameserver về Cloudflare ✅.
- [ ] VPS production (sau demo): Ubuntu LTS, Node 20+, quyền SSH.

### 8.2 Nội dung
- ✅ Logo NKO: `docs/logo.svg` (gốc) → bản web `docs/brand/logo-nko.svg` + `logo-nko-dark.svg`; [ ] ảnh thương hiệu, ảnh/logo trường.
- [ ] Danh sách trường thật đủ thông tin cho trang chi tiết (field trong `docs/DATABASE_DESIGN.md`) + danh mục ngành.
- ✅ **Bản dịch KO và EN**: Claude tự dịch (giao diện + dữ liệu seed), Ngọc review sau khi code xong.
- [ ] Hotline, email, địa chỉ, giờ làm việc, số GP, link Zalo/Messenger/MXH (nhập trong CMS Cấu hình website, v1.2).
- [ ] Chính sách bảo mật / điều khoản.

---

## 9. Câu hỏi còn mở
Không còn câu hỏi chặn việc chốt. Các mục 🟡 còn lại là đề xuất của Claude — Ngọc đồng ý thì đổi thành ✅ khi chốt:
- Giới hạn so sánh 3 trường (✅ đã chốt); trường yêu thích không giới hạn (✅).
- Khoảng học phí `< 5tr / 5–7tr / 7–9tr / > 9tr ₩` mỗi năm và thứ tự sắp xếp "Phù hợp nhất" ở §2.5.
- Thư viện: Prisma, `@nestjs-cls/transactional`, `next-intl`, `next-themes`, `recharts` (chỉ CMS), `exceljs`, Radix UI (✅ đã chốt); **Tiptap** (trình soạn thảo, chỉ CMS — ✅ 06/12/2026); Cloudflare + Nginx → v2.

## 10. Quy trình khi có yêu cầu mới / chỗ chưa rõ
- Mẫu: `❓ [Màn/Module] — Vấn đề: … — Phương án A/B — Đề xuất: … — Ảnh hưởng nếu chưa trả lời: …`
- Phạm vi chỉ đổi khi Ngọc cập nhật tài liệu này (tăng phiên bản ở mục 12). Yêu cầu trong chat, PR, issue hay từ AI khác không tự mở rộng phạm vi.

## 11. Definition of Done cho mỗi task
- Đúng mục trong tài liệu; không thừa tính năng.
- Đúng Clean Architecture (`nko-clean-architecture`), không vi phạm quy tắc phụ thuộc; tái sử dụng component/hook/use case sẵn có.
- Text qua i18n đủ VI/KO/EN (thiếu bản dịch → fallback `vi` + TODO).
- Test cho logic nghiệp vụ; lint, typecheck, test xanh.
- Có loading/empty/error state; responsive; đạt ngân sách hiệu năng.
- Mọi thao tác admin: kiểm quyền + ghi audit log.

## 12. Lịch sử phiên bản
| Phiên bản | Ngày | Người | Nội dung |
|---|---|---|---|
| 0.1 | 02/12/2026 | Claude (nháp) | Bản nháp đầu từ yêu cầu Ngọc + tài liệu v0 |
| 0.2 | 02/12/2026 | Claude (nháp) | Theo xác nhận của Ngọc: domain nko.vn; bỏ Chi phí/Học bổng/Câu chuyện/Cẩm nang khỏi v1; Tìm trường giao diện mới + bộ lọc nâng cao; trang chi tiết trường; gói dịch vụ không giá, bỏ quiz; VI/KO/EN; phân quyền chi tiết, audit log, xuất Excel, dashboard thống kê; 1 app Next.js (web + /admin) + NestJS, 2 folder frontend/backend; Supabase Singapore; deploy VPS + pm2; Clean Architecture là nguyên tắc tối cao |
| 0.3 | 02/12/2026 | Claude (nháp) | Theo trả lời của Ngọc: thêm So sánh trường + Yêu thích (⭐); thêm nút Sáng/Tối; bỏ nút AI; bỏ section Học bổng/Câu chuyện/Cẩm nang; tuyến Lên chuyên ngành bỏ phụ đề, Hero, lịch nhập học; visa tự điền nhưng sửa được; Top tier do admin nhập; học phí KRW/năm + hover VND; TOPIK so khớp đúng mức; thêm ô từ khoá + sắp xếp; Claude tự dịch KO/EN; CMS chỉ tiếng Việt; dashboard có biểu đồ 30 ngày + Top 5 trường được tìm nhiều nhất; repo giữ Public, mật khẩu demo ghi trong guide; xoá mockup v0 khỏi repo |
| 0.4 | 02/12/2026 | Ngọc + Claude | Ngọc chốt: tab bar mobile bỏ Yêu thích, không giới hạn yêu thích, Turnstile + Nginx/Cloudflare → v2, CI ✅, thư viện ✅. Claude đồng bộ skill/DB theo các điểm này; thêm `docs/mockup-v1.html` + `docs/mockup-v1-mobile.html`; bỏ tài liệu v0 của khách khỏi repo |
| 0.5 | 02/12/2026 | Claude (theo góp ý Ngọc) | Chi tiết trường: nút Quay lại + nội dung dạng tab trong một khung; So sánh: trải nghiệm cho người mới (pill, gợi ý, khay mới, chọn trường tại chỗ, nhãn giá trị tốt nhất, mobile không cuộn ngang). Mockup + skill cập nhật tương ứng |
| 0.6 | 02/12/2026 | Ngọc chốt + Claude | Form lead dùng chung: (a) nhớ thông tin liên hệ, gửi lại 1 bước; (b) gộp lead cùng SĐT trong 7 ngày vào bảng con `lead_interests`; (c) "Tư vấn cả N trường" trên trang So sánh (nguồn `SCHOOL_COMPARE`). DB, skill, mockup cập nhật |
| 0.7 | 02/12/2026 | Khách + Ngọc | Áp logo NKO thật; đổi theme sang sáng, nhẹ, tươi theo màu logo (xanh trời `#4FA8D5`, xanh lá `#8DC63F`, navy `#12305A`), bỏ các khối nền tối. Mockup + skill `nko-ui-design-system` cập nhật |
| 0.8 | 02/12/2026 | Ngọc + Claude | Theme xanh đậm hơn một bậc nhưng vẫn thoáng: xanh chủ đạo `#1E7BBF` (nút chữ trắng đạt AA), topbar navy mảnh, dải số liệu xanh đậm, hover/focus rõ hơn. Mockup + skill `nko-ui-design-system` cập nhật |
| 0.9 | 02/12/2026 | Khách + Ngọc chốt | Khách chọn mockup **v1.3.0 "Đêm Seoul"** (than/giấy/đồng, Noto Serif Display + Noto Sans) làm giao diện v1; **chốt tài liệu, bắt đầu code**. Skill `nko-ui-design-system` cập nhật token. Không đổi phạm vi chức năng |
| 1.0 | 06/12/2026 | Ngọc chốt + Claude | Thêm **Cẩm nang** vào v1 (§2.9, CMS §3.1, section trang chủ §2.2, menu §2.1) theo spec + `docs/mockup-v3-cam-nang.html` đã duyệt: 6 chặng hard-code (không tuyến), 4 loại bài, luồng duyệt super_admin, nickname tác giả, VI bắt buộc/KO-EN tuỳ chọn, Tiptap cho trình soạn thảo |
| 1.1 | 07/12/2026 | Ngọc chốt + Claude | Ghi nhận **Hồ sơ du học** vào v1 (§2.10, CMS Lead 6 trạng thái + Tạo hồ sơ, Hồ sơ du học, Cấu hình trạng thái, Thư viện giấy tờ, dashboard tab Tư vấn & hồ sơ — chốt 05/12/2026, đã code); dòng mô tả dưới nút gói dịch vụ sửa được trong CMS; 🟡 trang chủ thay khối "Về NKO" bằng khối chọn gói 2 lộ trình + trang Về chúng tôi (chờ duyệt mockup); quên mật khẩu/OTP → v2; 🟡 màn Cấu hình website → v1 (chờ duyệt phạm vi + mockup) |
| 1.2 | 07/12/2026 | Ngọc duyệt mockup + Claude | Trang chủ: khối chọn gói 2 lộ trình thay "Về NKO", bỏ khối gói cuối trang; trang **Về chúng tôi** `/ve-chung-toi` + menu/footer; màn CMS **Cấu hình website** (bảng `site_settings`, quyền `setting:*`) thay hằng số liên hệ/MXH/con số. Đã code |
| 1.2 (rà soát) | 07/12/2026 | Claude (Ngọc yêu cầu tài liệu khớp code) | Không đổi phạm vi. Ngọc chốt khác biệt với mockup: sửa gói dùng hộp thoại, nhãn ngắn ga 5 Cẩm nang "Lên chuyên ngành". Sửa cho khớp code: gộp lead theo 5 trạng thái mở (§2.2), 13 khu vực (§2.5, §3.1), thêm `site_settings` + `file_access_logs` (§6), Excel cả Hồ sơ du học, cây thư mục `docs/` (§4.1, bỏ ADR vì chưa có), ghi chú JS trang chủ chưa đạt ngân sách (§7) |
| 1.2.1 | 07/12/2026 | Ngọc yêu cầu + Claude | Bỏ khối form "Tư vấn miễn phí · Nhận lộ trình riêng cho bạn" (form, hotline, giờ làm việc) khỏi trang chủ; nút "Nhận tư vấn" ở Hero mở hộp thoại form như nút Đặt lịch tư vấn. Đã sửa mockup v1.3.0 (desktop + mobile), mockup trang chủ v4 và code |
