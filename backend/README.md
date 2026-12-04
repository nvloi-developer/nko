# nko backend (NestJS)

API cho website và CMS, tiền tố `/api/v1`. Swagger (môi trường dev): `/api/docs`. Hợp đồng API: `openapi.json`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run start:dev` | Chạy dev (watch), cổng 4000 |
| `npm run build && npm start` | Build & chạy production |
| `npm run migrate:deploy` | Áp migration Prisma lên DB trong `DIRECT_URL` |
| `npm run seed` | Dữ liệu như hệ thống thật: 74 trường, nhân viên, 150 học viên, 450 lead, nhật ký, 90 ngày truy cập; bucket ảnh `public-media` (chạy lại an toàn). `SEED_DEMO_DATA=false` = bộ tối thiểu cho e2e |
| `npm run typecheck` · `npm run lint` · `npm test` | Kiểm tra |
| `npm run openapi:export` | Xuất lại `openapi.json` (sau đó `npm run api:types` ở frontend) |

## Kiến trúc

Mỗi module trong `src/modules/<tên>/` chia 4 lớp (Clean Architecture):

- `domain/` — quy tắc nghiệp vụ thuần (không phụ thuộc Nest/Prisma). Ví dụ: luật gộp lead 7 ngày, luồng trạng thái lead, kiểm tra trường.
- `application/` — use case + cổng (interface) đọc/ghi.
- `infrastructure/` — cài đặt cổng bằng Prisma / Supabase.
- `presentation/` — controller + DTO (class-validator), quyền bằng `@RequirePermission`.

`src/shared/` chứa phần dùng chung: lỗi miền → mã lỗi API, envelope `{data, meta?}` / `{error:{code,message,details}}`, guard xác thực JWT Supabase (JWKS) + phân quyền (cache 30 giây), ghi Nhật ký trong cùng transaction, rate limit, gọi revalidate website.

Module: `schools`, `catalog` (ngành, khu vực), `service-packages`, `leads`, `students` (+ `/public/me`, yêu thích), `admins` (quản trị viên, phân quyền, `/admin/auth/me`), `audit-logs`, `analytics` (sự kiện + dashboard), `uploads` (URL ký tải ảnh), `health`.

## Bảo mật

- `.env` không commit. `SUPABASE_SERVICE_ROLE_KEY` và mật khẩu DB chỉ ở backend.
- Không ghi log SĐT, email, token, mật khẩu.
- Mọi bảng bật RLS và chặn truy cập trực tiếp từ trình duyệt; mọi dữ liệu đi qua API này.
