# Quản trị viên

- **Đường dẫn:** `/admin/admins`
- **Quyền:** Chỉ super_admin
- **Mục đích:** Tạo và quản lý tài khoản nhân viên.

## Thành phần
- Bảng: họ tên, email, vai trò, số quyền, đăng nhập gần nhất, hoạt động.
- Thêm (mật khẩu tạm tự sinh), sửa, đặt lại mật khẩu tạm, khoá/mở.

## Quy tắc
- Không tự khoá/hạ quyền chính mình; luôn còn ít nhất 1 super_admin hoạt động.
- Admin mới không có quyền nào → tạo xong chuyển sang màn Phân quyền.

## API (backend `/api/v1`)
- `/admin/admins` (CRUD, lock, reset-password)

## Mã nguồn
- `frontend/src/features/admin/admins/`
- `backend/src/modules/admins/`
