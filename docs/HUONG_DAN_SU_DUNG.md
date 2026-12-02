# Hướng dẫn cài đặt & chạy nko.vn v1 (máy local)

Tài liệu này dành cho người chạy hệ thống trên máy Windows/macOS để demo cho khách. Làm lần lượt từ trên xuống.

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

Schema đã được áp lên nko-dev. Với một database mới (hoặc khi có migration mới) chạy:

```bash
cd backend
npx prisma generate
npm run migrate:deploy   # áp migration (an toàn chạy lại)
npm run seed             # quyền, khu vực, ngành, gói dịch vụ, trường mẫu, bucket ảnh, 3 tài khoản demo
```

Seed chạy lại nhiều lần được (không nhân đôi dữ liệu). Mật khẩu tài khoản demo sẽ được đặt lại về giá trị trong `.env`.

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

### Chạy bản production trên máy (demo mượt hơn)
```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm start
```
**Backend phải đang chạy khi build frontend**: Next.js lấy sẵn dữ liệu trang chủ / danh sách trường lúc build. Nếu backend tắt, build vẫn qua nhưng các khối trường/gói sẽ trống cho tới khi trang được làm mới (tối đa 1 giờ, hoặc ngay khi sửa nội dung trong CMS).

Có sẵn `ecosystem.config.js` ở thư mục gốc nếu muốn chạy cả hai bằng PM2: `pm2 start ecosystem.config.js` (cần build trước).

## 7. Tài khoản demo

| Vai trò | Email | Mật khẩu | Dùng để |
|---|---|---|---|
| super_admin | `superadmin@nko.vn` | `Nko@NYrA0X9jm5` | Toàn quyền CMS, quản lý quản trị viên & phân quyền |
| admin (nhân viên) | `admin@nko.vn` | `Nko@tE50r48viT` | CMS với quyền giới hạn (xem màn Phân quyền để biết quyền đang có) |
| học viên | `student@nko.vn` | `Nko@DjuCcfYYiH` | Đăng nhập website, trường yêu thích, tài khoản |

> Đây là tài khoản demo (Ngọc đã đồng ý để trong repo). Đổi mật khẩu hoặc xoá trước khi lên production.

## 8. Kịch bản demo gợi ý

1. Trang chủ → tìm nhanh trường → danh sách **Tìm trường** (lọc khu vực, bậc học, học phí, TOPIK; sắp xếp).
2. Mở một trường → xem các tab, bấm **♡** (yêu thích) và **So sánh** → chọn thêm 1–2 trường → màn **So sánh**.
3. Gửi form **Nhận tư vấn** → vào CMS `/admin/leads` thấy lead mới; gửi lại cùng SĐT trong 7 ngày → lead được gộp ("2 yêu cầu").
4. CMS → **Trường** → sửa nội dung → **Lưu & đăng** → mở lại trang trường trên website thấy cập nhật sau vài giây.
5. Đăng nhập `admin@nko.vn` → menu chỉ hiện màn được cấp quyền. Dùng super_admin bỏ một quyền → admin tải lại trang là mất nút/màn đó.
6. **Nhật ký thao tác** ghi lại mọi thay đổi (trước/sau).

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
| Ảnh minh hoạ trang chủ không hiện | Lần chạy đầu cần Internet để tải ảnh nền (`scripts/fetch-images.mjs` chạy tự động trước `dev`/`build`). |

Tài liệu từng màn hình: [`docs/screens/`](screens/README.md).
