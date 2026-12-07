# NKO — Hướng dẫn sử dụng hệ thống v1 (v1.3 — thêm Hồ sơ du học, Cẩm nang, Cấu hình website, trang Về chúng tôi)

> File này chứa mật khẩu **tài khoản demo** (chỉ dùng khi chạy local / demo). Ngọc đổi hoặc xoá các tài khoản này trước khi deploy production. Mật khẩu bên dưới cũng là giá trị env `SEED_*` khi chạy seed.

Phần A (mục 1–10): cài đặt & chạy trên máy local. Phần B (mục 11–13): cách dùng website và CMS. Tài liệu chi tiết từng màn: [`docs/screens/`](screens/README.md).

| Hệ thống | Production | Máy local |
|---|---|---|
| Website | https://nko.vn | http://localhost:3000 |
| Website tiếng Hàn / tiếng Anh | https://nko.vn/ko · https://nko.vn/en | http://localhost:3000/ko · /en |
| CMS quản trị | https://nko.vn/admin | http://localhost:3000/admin |

# Phần A — Cài đặt & chạy

## 1. Hệ thống gồm những gì

| Thư mục | Vai trò | Cổng |
|---|---|---|
| `backend/` | API NestJS + Prisma, nói chuyện với Supabase Postgres | `http://localhost:4000` (API ở `/api/v1`, tài liệu API ở `/api/docs`) |
| `frontend/` | Next.js: website công khai (vi/ko/en) + CMS `/admin` | `http://localhost:3000` |

Cơ sở dữ liệu là Supabase project **nko-dev** (Singapore, ref `absznrhccpzpcpekbirz`). Đăng nhập dùng Supabase Auth (email + mật khẩu, Google). Ảnh CMS lưu ở Supabase Storage, bucket `public-media`.

Trình duyệt chỉ gọi `http://localhost:3000/api/v1/...`; Next.js chuyển tiếp sang backend. Vì vậy **luôn chạy backend trước frontend**.

## 2. Cài đặt một lần

1. Cài **Node.js 20 LTS** trở lên (kiểm tra: `node -v`).
2. Mở terminal tại thư mục dự án, cài thư viện cho từng phần:
   ```bash
   cd backend && npm ci
   cd ../frontend && npm ci
   ```

## 3. Cấu hình bí mật (không bao giờ commit)

### 3.1 Backend — `backend/.env`
Sao chép `backend/.env.example` thành `backend/.env`, rồi điền 2 giá trị lấy từ Supabase Dashboard của project nko-dev:

| Biến | Lấy ở đâu |
|---|---|
| `<DB_PASSWORD>` trong `DATABASE_URL` và `DIRECT_URL` | Project Settings → Database → Database password (nếu quên thì bấm Reset) |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API Keys → `service_role` / secret key |

`REVALIDATE_SECRET` đặt một chuỗi ngẫu nhiên bất kỳ, và **phải giống** giá trị trong `frontend/.env.local`.

**Email trạng thái hồ sơ (SMTP công ty, không bắt buộc khi chạy local):** điền `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. Email gửi bằng tiếng Việt, **sau 5 phút** kể từ lúc chuyển trạng thái (để tư vấn viên kịp hoàn tác). Để trống `SMTP_HOST` thì email nằm chờ trong bảng `email_outbox`, hệ thống chạy bình thường và chỉ ghi một cảnh báo.

> Service role key và mật khẩu DB chỉ nằm trong `backend/.env`. Không đặt chúng vào biến có tiền tố `NEXT_PUBLIC_`.

### 3.2 Frontend — `frontend/.env.local`
Sao chép `frontend/.env.example` thành `frontend/.env.local`. Các giá trị mặc định đã đúng cho máy local (publishable key của Supabase là khoá công khai, an toàn khi nằm ở trình duyệt). Chỉ cần sửa `REVALIDATE_SECRET` cho giống backend.

## 4. Cấu hình Supabase (làm một lần trên Dashboard)

1. **Authentication → Sign In / Providers → Email**: bật Email, **tắt "Confirm email"** (v1 không có OTP/xác nhận email). Nếu để bật, người đăng ký sẽ thấy thông báo "kiểm tra email" và phải bấm link mới đăng nhập được.
2. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: thêm `http://localhost:3000/auth/callback`
3. **Đăng nhập Google** (tuỳ chọn cho demo):
   - Vào Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (loại *Web application*).
   - Authorized redirect URI: `https://absznrhccpzpcpekbirz.supabase.co/auth/v1/callback`
   - Dán Client ID + Client Secret vào Supabase → Authentication → Providers → Google → Enable.
   - Nếu chưa làm bước này, nút "Tiếp tục với Google" sẽ báo lỗi; đăng nhập email vẫn chạy bình thường.
4. **Storage**: bucket `public-media` được tạo tự động khi chạy seed (bước 5). Không cần tạo tay.

## 5. Khởi tạo dữ liệu

Database nko-dev hiện **còn trống**. Lần đầu (và mỗi khi có migration mới) chạy:

```bash
cd backend
npx prisma generate
npm run migrate:deploy   # áp migration (an toàn chạy lại)
npm run seed             # đổ đầy dữ liệu như hệ thống đang chạy (mất khoảng 2–3 phút)
```

Seed tạo sẵn:

| Nhóm | Số lượng |
|---|---|
| Khu vực / Ngành | 13 khu vực · 28 ngành (1 ngành đang tắt) |
| Gói dịch vụ | 6 gói (2 lộ trình) |
| Trường | 74 trường: 71 đã đăng (6 trường nổi bật), 2 nháp, 1 lưu trữ · ~550 chương trình học · ~190 học bổng · ~340 ảnh |
| Tài khoản | 3 tài khoản demo (mục 7) · 5 nhân viên với quyền khác nhau (1 đã khoá) · 150 học viên |
| Hoạt động | ~440 lượt yêu thích trường · 450 lead (từ website và nhập tay) kèm người phụ trách, nhật ký liên hệ · ~1.250 dòng nhật ký thao tác · ~95.000 lượt truy cập trong 90 ngày (dashboard có số liệu ngay) |
| Hồ sơ du học | 24 trạng thái (2 lộ trình) · 15 loại giấy tờ + bộ giấy tờ theo lộ trình × bậc học · 3 mẫu email cờ/lối thoát · hồ sơ mẫu cho các lead đã "Tạo hồ sơ" (có cuộc gọi, email, giấy tờ, cờ, vài hồ sơ bị từ chối / trượt visa / đã rút). `student@nko.vn` có sẵn 1 hồ sơ để xem trên website. |
| Cẩm nang | 4 loại bài (Hướng dẫn, Học bổng, Chi phí, Câu chuyện học viên) · 21 bài mẫu của 5 tác giả (có nickname, vai trò, số năm kinh nghiệm): 17 đã đăng (5 bài ghim, 8 bài có bản KO/EN, 1 bài đang có bản sửa chờ duyệt), 1 nháp, 1 chờ duyệt, 1 bị trả lại, 1 hẹn giờ · bài hướng dẫn gắn sẵn cho 6 trạng thái hồ sơ |

- Tên trường thật nhưng **mọi con số (học phí, học bổng, số SV…) là dữ liệu mẫu**, nên tên trường có tiền tố "[Mẫu]".
- Seed chạy lại nhiều lần được, không nhân đôi: trường được cập nhật theo slug; lead, nhật ký và số liệu truy cập do seed tạo sẽ được thay mới (ngày tháng tính lại theo hôm nay). Dữ liệu Ngọc tự nhập trong CMS hoặc khách gửi trên website **không bị đụng tới**. Mật khẩu tài khoản demo được đặt lại về giá trị trong `.env`.
- Chỉ muốn dữ liệu tối thiểu (14 trường + 3 tài khoản, dùng cho test tự động): `SEED_DEMO_DATA=false npm run seed`. Đổi số lượng: `SEED_STUDENT_COUNT`, `SEED_LEAD_COUNT`, `SEED_ANALYTICS_DAYS`.

## 6. Chạy hằng ngày

Mở **2 terminal**:

```bash
# Terminal 1 — backend (chạy trước)
cd backend
npm run start:dev        # đợi dòng "NKO API on http://localhost:4000/api/v1"

# Terminal 2 — frontend
cd frontend
npm run dev              # mở http://localhost:3000
```

- Website: <http://localhost:3000> (tiếng Hàn: `/ko`, tiếng Anh: `/en`)
- CMS: <http://localhost:3000/admin>
- Tài liệu API (Swagger): <http://localhost:4000/api/docs>
- Kiểm tra backend sống: <http://localhost:4000/api/v1/health>

**Log ở terminal backend** (bật sẵn khi `NODE_ENV=development`):
- `[HTTP]`: mỗi request in ra method, đường dẫn, mã trả về, thời gian, kèm `query` và `body`. Số điện thoại, email, mật khẩu, token được thay bằng `***`.
- `[SQL]`: từng câu SQL Prisma chạy, kèm tham số và thời gian chạy.
- Tắt bớt cho đỡ rối: đặt `LOG_SQL=false` hoặc `LOG_HTTP=false` trong `backend/.env` rồi chạy lại backend. Production luôn tắt, trừ khi đặt `true`.

### Chạy bản production trên máy (demo mượt hơn)
```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm start
```
**Backend phải đang chạy khi build frontend**: Next.js lấy sẵn dữ liệu trang chủ / danh sách trường lúc build. Nếu backend tắt, build vẫn qua nhưng các khối trường/gói sẽ trống cho tới khi trang được làm mới (tối đa 1 giờ, hoặc ngay khi sửa nội dung trong CMS).

Có sẵn `ecosystem.config.js` ở thư mục gốc nếu muốn chạy cả hai bằng PM2: `pm2 start ecosystem.config.js` (cần build trước).

## 7. Tài khoản demo

| Vai trò | Ai giữ | Email | Mật khẩu | Đăng nhập tại |
|---|---|---|---|---|
| Super admin | Công ty | superadmin@nko.vn | `Nko@NYrA0X9jm5` | /admin/login |
| Admin (dùng thử) | Khách hàng | admin@nko.vn | `Nko@tE50r48viT` | /admin/login |
| Học viên mẫu | Demo | student@nko.vn | `Nko@DjuCcfYYiH` | /dang-nhap |

- Admin dùng thử được cấp sẵn: Dashboard (xem) · Trường, Ngành, Khu vực, Gói dịch vụ, Bài viết Cẩm nang (xem/thêm/sửa/xoá) · Lead và Hồ sơ du học (xem/thêm/sửa/xuất Excel) · Học viên (xem/xuất Excel). Không có Cấu hình website, Nhật ký thao tác, Quản trị viên, Phân quyền — super admin có thể cấp thêm để khách thử tính năng phân quyền.
- Nhân viên mẫu (mật khẩu giống `admin@nko.vn`): `tuvan.ha@nko.vn` (tư vấn: lead, học viên, xuất Excel, viết bài) · `tuvan.huy@nko.vn` (tư vấn, không xuất Excel, viết bài) · `noidung.mai@nko.vn` (nội dung: trường, ngành, gói, bài viết) · `quanly.khoa@nko.vn` (quản lý: xem lead/học viên, xuất Excel, nhật ký) · `tuvan.tam@nko.vn` (đã khoá — thử đăng nhập để thấy bị chặn).
- 150 học viên mẫu có email dạng `ten.ho@demo.nko.vn`, mật khẩu giống `student@nko.vn`.
- Email `@nko.vn` chỉ là tên đăng nhập (không cần hộp thư thật). Email trạng thái hồ sơ chỉ gửi khi đã cấu hình SMTP (mục 3.1).

## 8. Kịch bản demo gợi ý

1. Trang chủ → tìm nhanh trường → danh sách **Tìm trường** (lọc khu vực, bậc học, học phí, TOPIK; sắp xếp).
2. Mở một trường → xem các tab, bấm **⭐** (yêu thích) và **So sánh** → chọn thêm 1–2 trường → màn **So sánh**.
3. Gửi form **Nhận tư vấn** → vào CMS `/admin/leads` thấy lead mới; gửi lại cùng SĐT trong 7 ngày → lead được gộp (thêm một dòng trong mục quan tâm).
4. CMS → **Trường** → sửa nội dung → **Lưu & đăng** → mở lại trang trường trên website thấy cập nhật sau vài giây.
5. **Lead → Hồ sơ du học**: mở một lead → đổi trạng thái, ghi nhật ký liên hệ → **Tạo hồ sơ** → vào hồ sơ, **Chuyển trạng thái** (bước "gọi trước" bắt buộc tick đã gọi), thấy thanh **Hoàn tác** 5 phút; tab Giấy tờ: xem file, đánh dấu Đạt / Yêu cầu bổ sung. Đăng nhập website bằng `student@nko.vn` → **Tài khoản → Hồ sơ du học** để thấy góc nhìn học viên (đồng ý điều khoản rồi tải giấy tờ).
6. Super admin → **Cấu hình hồ sơ**: đổi thứ tự / tên trạng thái, tick lộ trình dùng trạng thái, bật email và sửa mẫu; **Thư viện giấy tờ**: bấm ô để đổi bắt buộc / tuỳ chọn. Dashboard tab **Tư vấn & hồ sơ**: KPI, phễu lead, **Bàn giao** việc khi tư vấn viên nghỉ.
7. **Cẩm nang**: website → menu **Cẩm nang** → bấm một ga trên tuyến 6 chặng, lọc loại bài → mở bài (mục lục, câu trả lời nhanh, khối checklist / chi phí / FAQ, thẻ tác giả, form hỏi tác giả) → bấm **Lưu**, xem lại ở **Tài khoản → Đã lưu**. Trang chủ có khối **Hành trình du học Hàn**; trang trường có mục **Bài viết liên quan**. CMS: đăng nhập `admin@nko.vn` → **Bài viết Cẩm nang → Viết bài mới** → chèn khối NKO → **Gửi duyệt**; đăng nhập super admin → tab **Chờ duyệt** → xem trước rồi **Duyệt ngay** / **Hẹn giờ** / **Trả lại** (phải ghi lý do). Gửi form tư vấn trong bài → lead nguồn "Bài viết Cẩm nang" kèm tên bài.
8. Đăng nhập `admin@nko.vn` → menu chỉ hiện màn được cấp quyền. Dùng super_admin bỏ một quyền → admin tải lại trang là mất nút/màn đó.
9. **Nhật ký thao tác** ghi lại mọi thay đổi (trước/sau).

## 9. Lệnh kiểm tra chất lượng

```bash
cd backend  && npm run typecheck && npm run lint && npm test
cd frontend && npm run typecheck && npm run lint && npm test && npm run i18n:check
```

Khi đổi API ở backend: `cd backend && npm run openapi:export`, rồi `cd frontend && npm run api:types`.

## 10. Lỗi thường gặp

| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| Website hiện "Không tải được dữ liệu" | Backend chưa chạy hoặc sai `API_INTERNAL_URL`. Chạy backend trước. |
| Backend báo `P1001 Can't reach database` | Sai mật khẩu DB trong `DATABASE_URL`, hoặc mạng chặn cổng 5432. |
| Đăng nhập CMS báo "không có quyền quản trị" | Tài khoản là học viên. Dùng tài khoản admin/super_admin ở mục 7. |
| Tải ảnh trong CMS thất bại | Chưa chạy `npm run seed` (bucket chưa có) hoặc thiếu `SUPABASE_SERVICE_ROLE_KEY`. |
| Sửa trong CMS nhưng website chưa đổi | `REVALIDATE_SECRET` ở 2 file `.env` không giống nhau. Website vẫn tự cập nhật sau tối đa 1 giờ. |
| Đăng ký xong không vào được | Supabase còn bật "Confirm email" (xem mục 4.1). |
| Seed / backend báo `@prisma/client did not initialize yet` | Chưa tạo lại Prisma client sau khi kéo code mới. Chạy `npm install` (tự chạy `prisma generate`) hoặc `npm run prisma:generate` trong `backend`. |
| Chuyển trạng thái báo "Hồ sơ vừa được người khác cập nhật" | Hai người sửa cùng lúc. Màn tự tải lại, kiểm tra rồi làm lại. |
| Không mở được file giấy tờ | Link xem file chỉ sống 60 giây; bấm "Xem" lại. Kiểm tra trình duyệt không chặn cửa sổ mới. |
| CMS báo lỗi khi mở **Bài viết Cẩm nang**, hoặc website không có trang Cẩm nang | Chưa áp migration mới. Chạy `npm run migrate:deploy` trong `backend` (thêm `npm run seed` nếu muốn bài mẫu). |
| CMS báo lỗi khi mở **Cấu hình website**, hoặc thanh trên cùng hiện số mặc định dù đã sửa | Chưa áp migration `site_settings`: chạy `npm run migrate:deploy` trong `backend`. Nếu đã lưu mà website chưa đổi, kiểm tra `REVALIDATE_SECRET` ở backend và frontend giống nhau. |
| Trình soạn bài trắng / báo thiếu module `@tiptap/...` | Chưa cài thư viện mới. Chạy `npm install` trong `frontend`. |
| Ảnh minh hoạ trang chủ không hiện | Lần chạy đầu cần Internet để tải ảnh nền (`scripts/fetch-images.mjs` chạy tự động trước `dev`/`build`). |

---

# Phần B — Cách sử dụng

## 11. Website — dành cho người dùng
1. **Đổi ngôn ngữ**: nút VI / KO / EN ở góc trên.
2. **Nhận tư vấn**: điền form ở trang chủ (Họ tên, SĐT/Zalo, Loại hồ sơ, Bậc học) → NKO nhận được trong CMS mục Lead.
3. **Gói dịch vụ**: ngay dưới đầu trang chủ, bấm nút *Du học từ Việt Nam* hoặc *Lên chuyên ngành tại Hàn* để xem gói của lộ trình đó (hoặc menu "Gói dịch vụ" → trang riêng của từng lộ trình) → bấm Đăng ký / Nhận báo giá ở gói muốn chọn.
   **Về chúng tôi**: menu "Về chúng tôi" (cũng có ở chân trang): câu chuyện NKO, 4 cam kết, nút đặt lịch tư vấn. Quy trình 5 bước và các con số nằm ở trang chủ.
4. **Tìm trường**: menu "Trường & Ngành" → gõ tên trường hoặc dùng bộ lọc (Khu vực, Loại hình, Top tier, Bậc học, Ngành, Học phí/năm, TOPIK), chọn cách sắp xếp → bấm "Xem chi tiết" để xem đầy đủ thông tin trường và gửi yêu cầu tư vấn. Rê chuột vào học phí (₩) để xem số tiền quy đổi VND.
5. **Yêu thích**: bấm ⭐ trên thẻ trường để lưu; xem lại ở biểu tượng ⭐ trên header. Đăng nhập để lưu trên mọi thiết bị.
6. **So sánh**: tick "So sánh" trên 2–3 trường → bấm "So sánh ngay" ở khay dưới màn hình.
7. **Giao diện Sáng/Tối**: nút cạnh nút đổi ngôn ngữ.
8. **Tài khoản**: Đăng ký bằng email hoặc Google, chọn loại hồ sơ; trang Tài khoản để sửa họ tên, SĐT, loại hồ sơ.
9. **Hồ sơ du học** (Tài khoản → Hồ sơ du học): hiện khi NKO đã tạo hồ sơ với đúng email tài khoản (tự liên kết khi đăng nhập). Xem trạng thái, giai đoạn, tư vấn viên phụ trách, các bước, lịch sử cập nhật; tick đồng ý điều khoản xử lý giấy tờ một lần rồi tải giấy tờ (PDF/JPG/PNG/WEBP, tối đa 10 MB), tải biểu mẫu nếu có, xem lời nhắn khi NKO yêu cầu bổ sung. Nếu trạng thái hiện tại có bài hướng dẫn, hồ sơ hiện link "Đọc hướng dẫn".
10. **Cẩm nang**: menu "Cẩm nang". Hành trình du học vẽ thành tuyến metro 6 chặng (Tìm hiểu & chọn trường → Làm thêm, tốt nghiệp & sau du học); bấm một ga để xem bài của chặng đó, lọc theo loại bài, tìm theo tiêu đề. Bài không gắn chặng nằm ở kệ "Kinh nghiệm chung". Trong bài: mục lục, câu trả lời nhanh, checklist tick được (nhớ trên máy), bảng chi phí, thẻ trường, câu hỏi thường gặp, nút Lưu / Chia sẻ, bài tiếp theo cùng chặng, form hỏi tác giả. Bài chỉ hiện ở ngôn ngữ đã có bản dịch (tiếng Việt luôn có). Bài đã lưu: **Tài khoản → Đã lưu** (khách chưa đăng nhập lưu trên máy).

## 12. CMS — dành cho nhân viên NKO
| Mục | Dùng để | Ai thấy |
|---|---|---|
| Dashboard | Tab **Website**: lượt truy cập, khách truy cập, lượt tìm trường, lượt xem trường, lead và học viên mới (hôm nay / 7 ngày / 30 ngày), biểu đồ 30 ngày, Top 5 trường được tìm nhiều nhất. Tab **Tư vấn & hồ sơ** (chỉ Super admin): lead chưa giao / quá hạn, tỉ lệ chuyển lead → hồ sơ, hồ sơ đang mở / đứng yên, tỉ lệ thành công, phễu lead, hồ sơ theo giai đoạn, bảng tư vấn viên với nút **Bàn giao**, hồ sơ đứng yên lâu nhất | Có quyền Dashboard |
| Trường | Thêm/sửa trường (gồm Top tier), chương trình đào tạo, học bổng, ảnh, nội dung 3 ngôn ngữ; bật "Nổi bật" để trường xuất hiện ở trang chủ và màn Tìm trường | Có quyền Trường |
| Ngành, Khu vực | Danh mục dùng cho bộ lọc | Có quyền tương ứng |
| Gói dịch vụ | Sửa tên gói, quyền lợi, dòng mô tả dưới nút (vd. "Tư vấn & đánh giá hồ sơ miễn phí", để trống thì ẩn), thứ tự cho 2 tuyến | Có quyền Gói dịch vụ |
| Lead | Tab Đang chăm sóc / Hôm nay / Quá hẹn / Chưa giao (Super admin), chip trạng thái có số (Mới, Đang liên hệ, Đã tư vấn, Đang cân nhắc, Chăm sóc dài hạn, Không thành), tìm nhanh + lọc nâng cao. Mở lead: đổi trạng thái (Đang cân nhắc / Chăm sóc dài hạn cần hẹn ngày, Không thành cần lý do), giao người phụ trách (Super admin), hẹn ngày liên hệ, ghi nhật ký liên hệ, ghi chú, **Tạo hồ sơ**. Thêm lead nhập tay (Hotline, đến văn phòng…), xuất Excel. Admin chỉ thấy lead được giao cho mình | Có quyền Lead |
| Hồ sơ du học | Tab Đang xử lý / Yêu cầu bổ sung / Tạm hoãn / Quá 7 ngày / Đã đóng, chip giai đoạn, lọc lộ trình, trạng thái, kỳ nhập học. Trong hồ sơ: **Tiến độ** (chuyển trạng thái, được nhảy cóc, quay lại phải ghi lý do, bước "gọi trước" bắt buộc gọi, email gửi sau 5 phút và **Hoàn tác** trong 5 phút), **Giấy tờ** (xem file qua link 60 giây, tải lên thay học viên, Đạt / Yêu cầu bổ sung, thêm giấy tờ ngoài bộ), **Lịch sử**, **Ghi chú nội bộ**, **Thông tin học viên** (sửa, liên kết tài khoản web). Cờ Yêu cầu bổ sung / Tạm hoãn, Học viên rút hồ sơ, Bị từ chối / Trượt visa → tạo hồ sơ mới liên kết. Đổi phụ trách (Super admin) | Có quyền Hồ sơ du học |
| Cấu hình hồ sơ → Trạng thái | Thêm / đổi tên / sắp xếp trạng thái, tick lộ trình Du học từ VN / Lên chuyên ngành dùng trạng thái nào, bắt buộc gọi trước, bật email và sửa mẫu (chèn biến), loại kết thúc, **bài hướng dẫn (Cẩm nang)** hiện cho học viên ở trạng thái đó, ẩn / xoá; mẫu email cho cờ Yêu cầu bổ sung, Tạm hoãn, Đã rút | Chỉ Super admin |
| Cấu hình hồ sơ → Thư viện giấy tờ | Loại giấy tờ, hướng dẫn cho học viên, biểu mẫu tải về; bộ giấy tờ theo lộ trình × bậc học (bắt buộc / tuỳ chọn). Thay đổi chỉ áp dụng cho hồ sơ tạo sau đó | Chỉ Super admin |
| Bài viết Cẩm nang | Tab Chờ duyệt / Nháp / Bị trả lại / Hẹn giờ / Đã đăng / Lưu trữ có số đếm, tìm theo tiêu đề, lọc loại bài; Super admin thấy thêm KPI (lượt đọc, lead từ bài, lead / 100 người đọc, tỉ lệ đọc tiếp). Trình soạn: tiêu đề, tóm tắt, 3 câu trả lời nhanh, nội dung (H2/H3, đậm, nghiêng, danh sách, trích dẫn, link, bảng) và 8 khối NKO (Thẻ trường, Checklist, Bảng chi phí, Học bổng, Mẹo, FAQ, YouTube, Ảnh); tiếng Việt bắt buộc, KO/EN tuỳ chọn; ảnh bìa, loại bài, chặng (0–n, chặng đầu là chặng chính), trường liên quan, đường dẫn; **Xem trước**. Admin **Gửi duyệt**; Super admin **Duyệt ngay** / **Hẹn giờ** / **Trả lại** kèm lý do, ghim bài, lưu trữ. Sửa bài đang hiển thị tạo **bản sửa** chờ duyệt, bài cũ vẫn hiện tới khi duyệt. Nút **Hồ sơ tác giả của tôi**: nickname, vai trò, số năm kinh nghiệm, ảnh (hiện ở đầu và cuối bài). Admin chỉ thấy bài của mình | Có quyền Bài viết |
| Danh mục bài viết | Thêm / sửa / xoá loại bài (VI bắt buộc, KO/EN tuỳ chọn), thứ tự; xem số bài theo 6 chặng (chặng cố định trong code) | Chỉ Super admin |
| Học viên | Xem danh sách, khoá/mở tài khoản, xuất Excel | Có quyền Học viên |
| Cấu hình website | Sửa hotline, email, giờ làm việc, địa chỉ, số giấy phép; link Zalo / Messenger / Facebook / KakaoTalk (để trống = ẩn nút đó); 4 con số ở đầu trang chủ và 4 con số ở dải "NKO qua những con số". Khung bên phải xem trước; bấm **Lưu**, website cập nhật sau vài giây. Một bản dùng cho cả 3 ngôn ngữ | Có quyền Cấu hình website |
| Nhật ký thao tác | Xem ai đã thay đổi gì, khi nào | Có quyền Nhật ký |
| Quản trị viên | Tạo/khoá admin, đặt mật khẩu tạm | Chỉ Super admin |
| Phân quyền | Tick quyền Xem/Thêm/Sửa/Xoá/Xuất cho từng admin theo từng màn | Chỉ Super admin |

**Lưu ý phân quyền:** admin không có quyền "Xem" của màn nào thì màn đó không hiện trong menu và không mở được. Thay đổi quyền có hiệu lực ở thao tác tiếp theo của admin đó (chậm nhất khoảng 30 giây).

## 13. Hỗ trợ
Liên hệ đội phát triển: (điền sau).
