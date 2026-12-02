# Học viên

- **Đường dẫn:** `/admin/students`
- **Quyền:** `student:read`, `student:update`, `student:export`
- **Mục đích:** Danh sách tài khoản học viên.

## Thành phần
- Lọc: từ khoá, loại hồ sơ, trạng thái.
- Cột: học viên (tên, email), SĐT, loại hồ sơ, số trường yêu thích, số lead, ngày đăng ký, đăng nhập gần nhất, hoạt động.
- Xuất Excel.

## Quy tắc
- Khoá tài khoản hỏi xác nhận; học viên bị khoá không đăng nhập được, dữ liệu giữ nguyên.
- Khác mockup: chưa có cột/bộ lọc "Đăng nhập bằng" (Email/Google) vì backend chưa lưu thông tin này.

## API (backend `/api/v1`)
- `GET /admin/students`
- `PATCH /admin/students/:id/lock`
- `GET /admin/students/export`

## Mã nguồn
- `frontend/src/features/admin/students/`
- `backend/src/modules/students/`
