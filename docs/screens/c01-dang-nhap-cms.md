# Đăng nhập CMS

- **Đường dẫn:** `/admin/login`
- **Quyền:** Công khai
- **Mục đích:** Đăng nhập bằng email + mật khẩu cho admin/super_admin.

## Thành phần
- Form email, mật khẩu; thông báo khi hết phiên, bị khoá, không phải quản trị viên.

## Quy tắc
- Đăng nhập xong vào màn đầu tiên mình có quyền (không có quyền Dashboard thì vào màn khác).
- Mỗi phiên đăng nhập ghi Nhật ký một dòng LOGIN.

## API (backend `/api/v1`)
- Supabase Auth
- `GET /admin/auth/me`

## Mã nguồn
- `frontend/src/app/admin/login/page.tsx`
- `frontend/src/features/admin/shared/ui/admin-login-form.tsx`
