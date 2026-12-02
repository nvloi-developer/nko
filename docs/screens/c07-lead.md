# Lead tư vấn

- **Đường dẫn:** `/admin/leads`
- **Quyền:** `lead:read`, `lead:update`, `lead:export`
- **Mục đích:** Xử lý yêu cầu tư vấn.

## Thành phần
- Lọc: tên/SĐT, trạng thái, tuyến, nguồn, khoảng ngày.
- Ngăn chi tiết: thông tin, thanh trạng thái, đổi trạng thái, lịch sử quan tâm (các yêu cầu đã gộp), ghi chú nội bộ.
- Xuất Excel theo bộ lọc.

## Quy tắc
- Luồng trạng thái: Mới → Đã liên hệ → Đã chốt; Mới/Đã liên hệ → Đóng.
- Hai người sửa cùng lúc → báo dữ liệu đã thay đổi, tải lại.
- Xuất Excel ghi nhật ký EXPORT.

## API (backend `/api/v1`)
- `GET /admin/leads[/:id]`
- `PATCH …/status`, `…/note`
- `GET /admin/leads/export`

## Mã nguồn
- `frontend/src/features/admin/leads/`
- `backend/src/modules/leads/`
