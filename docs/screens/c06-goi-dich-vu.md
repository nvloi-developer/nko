# Gói dịch vụ

- **Đường dẫn:** `/admin/service-packages`
- **Quyền:** `service_package:*`
- **Mục đích:** Quản lý gói hiển thị ở website.

## Thành phần
- Chọn tuyến; bảng gói với ↑↓ đổi thứ tự, bật/tắt Nổi bật & Hiển thị.
- Dialog: mã, tuyến, tên/phụ đề/nhãn 3 ngôn ngữ, quyền lợi kéo thả.

## Quy tắc
- Không có giá ở v1.
- Lead cũ vẫn giữ tên gói khi gói bị xoá.

## API (backend `/api/v1`)
- `/admin/service-packages` (CRUD)

## Mã nguồn
- `frontend/src/features/admin/service-packages/`
- `backend/src/modules/service-packages/`
