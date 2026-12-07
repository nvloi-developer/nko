---
name: nko-auth
description: Xác thực và phân quyền NKO — Supabase Auth (Google + email/mật khẩu, không OTP), chọn loại hồ sơ khi đăng ký, NestJS xác minh JWT, role student/admin/super_admin, phân quyền chi tiết theo màn hình × hành động do super_admin cấp, ẩn menu/chặn route khi không có quyền, đăng nhập CMS /admin. Dùng khi làm đăng ký, đăng nhập, đăng xuất, OAuth callback, session, guard, permission, ma trận phân quyền, menu CMS theo quyền, hoặc tài khoản học viên/admin.
---

# NKO Auth & Permissions (BẢN NHÁP v0.3)

Đọc kèm: `nko-clean-architecture`, `nko-backend-api` §6, `nko-cms-admin`.

## 1. Đã chốt ✅
- Học viên: **Google** hoặc **email + mật khẩu**. Không OTP, không xác nhận email (tắt "Confirm email" trong Supabase Auth).
- Đăng ký (cả Google lần đầu) **bắt buộc chọn loại hồ sơ** `STUDY_FROM_VN | MAJOR_IN_KR`.
- CMS: email + mật khẩu tại `/admin/login`; admin do super_admin tạo.
- **Phân quyền chi tiết**: super_admin cấp quyền `resource:action` cho từng admin; không có quyền → không thấy màn, không vào được.
- ⛔ v2: Quên mật khẩu + OTP email (SMTP — ❓ Ngọc đang cân nhắc đưa vào v1), Facebook/Zalo/KakaoTalk.

## 2. Kiến trúc
- **Supabase Auth** quản lý tài khoản, mật khẩu, OAuth Google, phát JWT. Frontend dùng `@supabase/ssr` (session trong cookie) chỉ để đăng nhập/đăng xuất/lấy access token — gói trong `AuthGateway` (infrastructure) để component không gọi Supabase trực tiếp.
- Gọi backend: `Authorization: Bearer <access_token>` (server component đọc từ cookie; client lấy từ session).
- Backend xác minh JWT bằng **JWKS** (`https://<project>.supabase.co/auth/v1/.well-known/jwks.json`, kiểm `iss`, `aud=authenticated`, `exp`) — port `TokenVerifier`, cài đặt `SupabaseJwksTokenVerifier` (cache JWKS).
- Role, `is_locked`, quyền đọc từ DB (`profiles`, `user_permissions`) — **không** dùng `user_metadata`.

## 3. Mô hình quyền (RBAC + per-user grant)
```ts
// shared/domain/constants/permissions.ts (backend) — frontend có bản giống hệt
export const PERMISSION_RESOURCES = {
  DASHBOARD: 'dashboard', SCHOOL: 'school', MAJOR: 'major', REGION: 'region',
  SERVICE_PACKAGE: 'service_package', LEAD: 'lead', STUDENT: 'student', AUDIT_LOG: 'audit_log',
} as const;
export const PERMISSION_ACTIONS = { READ: 'read', CREATE: 'create', UPDATE: 'update', DELETE: 'delete', EXPORT: 'export' } as const;
export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard:read',
  SCHOOL_READ: 'school:read', SCHOOL_CREATE: 'school:create', SCHOOL_UPDATE: 'school:update', SCHOOL_DELETE: 'school:delete',
  MAJOR_READ: 'major:read', /* … create/update/delete */
  REGION_READ: 'region:read', /* … */
  SERVICE_PACKAGE_READ: 'service_package:read', /* … */
  LEAD_READ: 'lead:read', LEAD_UPDATE: 'lead:update', LEAD_EXPORT: 'lead:export',
  STUDENT_READ: 'student:read', STUDENT_UPDATE: 'student:update', STUDENT_EXPORT: 'student:export',
  AUDIT_LOG_READ: 'audit_log:read',
} as const;
// PERMISSION_MATRIX: resource → actions hợp lệ (dùng để render ma trận và seed)
```
- `super_admin`: mọi quyền + `@SuperAdminOnly` (Quản trị viên, Phân quyền). Hai màn này **không** nằm trong catalog nên không thể cấp cho admin (chống leo thang quyền).
- `admin`: chỉ quyền trong `user_permissions`; mặc định rỗng.
- Domain: `Actor { id, role, permissions: ReadonlySet<PermissionCode> }` với `actor.can(code)` — dùng chung cho guard và use case (vd use case cập nhật lead kiểm thêm điều kiện nghiệp vụ).
- Quy tắc nghiệp vụ (domain, có test): không tự khoá/hạ quyền mình; luôn còn ≥ 1 super_admin hoạt động; chỉ cấp quyền có trong `PERMISSION_MATRIX`; `create/update/delete/export` tự kéo theo `read` của cùng resource (UI tick tự động, backend chuẩn hoá).

## 4. Thực thi quyền (3 lớp)
1. **Backend (lớp quyết định)**: `PermissionGuard` + `@RequirePermission`. Thiếu → 403 `PERMISSION_DENIED`.
2. **Route CMS**: layout `app/admin/(panel)/layout.tsx` (server) gọi `/admin/auth/me`; mỗi page khai báo `requiredPermission` trong `ADMIN_NAV` config; không có quyền → `forbidden()`/redirect về màn đầu tiên được phép (hoặc trang "Bạn chưa được cấp quyền nào").
3. **UI**: menu sinh từ `ADMIN_NAV` lọc theo quyền (màn không có `read` biến mất); nút Thêm/Sửa/Xoá/Xuất bọc `<PermissionGate permission={...}>`. Hook `usePermissions()` dùng chung.
- Đổi quyền có hiệu lực ở request kế tiếp (backend xoá cache quyền của user ngay; frontend refetch `/admin/auth/me` khi focus lại cửa sổ và khi nhận 403).

## 5. Luồng học viên (website)
1. **Đăng ký email**: họ tên, email, mật khẩu (≥ 8 ký tự, có chữ và số), loại hồ sơ, checkbox chính sách → `signUp` → đăng nhập ngay → `POST /public/me/onboarding`.
2. **Google**: `signInWithOAuth({ provider: 'google', redirectTo: <origin>/auth/callback })` → callback đổi code lấy session → `profile_type` null thì chuyển `/dang-ky/chon-loai-ho-so` (bắt buộc trước khi vào trang cần đăng nhập).
3. **Đăng nhập email**: lỗi chung "Email hoặc mật khẩu không đúng".
4. **Đăng xuất**: xoá session + cookie.
5. Tài khoản bị khoá → 403 `ACCOUNT_LOCKED` → UI báo liên hệ NKO.
- Trang chỉ cho student: `/tai-khoan`. Admin đăng nhập website vẫn dùng được như student (không thấy gì của CMS trên website).

## 6. Luồng admin
- `/admin/login`: email + mật khẩu (không đăng ký, không Google). Sau đăng nhập gọi `GET /admin/auth/me`: role không phải `admin|super_admin` → đăng xuất + "Không có quyền truy cập"; tài khoản khoá → báo khoá.
- Tạo admin (super_admin): backend dùng `SUPABASE_SERVICE_ROLE_KEY` gọi Supabase Admin API tạo user (email + mật khẩu tạm) → transaction tạo profile role `admin` + quyền ban đầu + audit; lỗi transaction → xoá auth user vừa tạo (bù trừ).
- Đặt lại mật khẩu admin: super_admin đặt mật khẩu tạm qua Admin API (v1 chưa có email).
- super_admin đầu tiên + tài khoản demo tạo bằng seed từ env.

## 7. Cấu hình ngoài (công ty cung cấp)
- Google Cloud OAuth Client (Web): redirect URI `https://<project>.supabase.co/auth/v1/callback`; consent screen (tên app, logo, email hỗ trợ, domain `nko.vn`, link chính sách bảo mật).
- Supabase Auth → URL Configuration: Site URL `https://nko.vn`; Redirect URLs: `https://nko.vn/**`, `http://localhost:3000/**`.

## 8. An toàn
- Không tự lưu token vào `localStorage`; `@supabase/ssr` quản lý cookie.
- Không log token/mật khẩu. `SUPABASE_SERVICE_ROLE_KEY` chỉ ở backend, không bao giờ `NEXT_PUBLIC_*`.
- Rate-limit đăng nhập: giới hạn sẵn của Supabase Auth. ⛔ CAPTCHA (Turnstile) → v2.
