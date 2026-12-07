# Gói dịch vụ

- **Đường dẫn:** `/admin/service-packages`
- **Quyền:** `service_package:*`
- **Mục đích:** Quản lý gói hiển thị ở website.

## Thành phần
- Chọn tuyến; bảng gói với ↑↓ đổi thứ tự, bật/tắt Nổi bật & Hiển thị.
- Hộp thoại (dialog giữa màn, không dùng drawer như mockup — Ngọc chốt 07/12/2026) thêm/sửa: mã, tuyến, tên/phụ đề/nhãn 3 ngôn ngữ, quyền lợi kéo thả, dòng mô tả dưới nút (v1.1, để trống = ẩn).

## Quy tắc
- Không có giá ở v1.
- Lead cũ vẫn giữ tên gói khi gói bị xoá.
- Lưu là làm mới trang chủ và trang gói (revalidate tag).

## API (backend `/api/v1`)
- `/admin/service-packages` (CRUD)

## Mã nguồn
- `frontend/src/features/admin/service-packages/`
- `backend/src/modules/service-packages/`
