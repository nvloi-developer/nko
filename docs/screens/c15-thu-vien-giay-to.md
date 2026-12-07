# Cấu hình hồ sơ → Thư viện giấy tờ

- **Đường dẫn:** `/admin/document-library`
- **Quyền:** Chỉ super_admin
- **Mục đích:** Một thư viện giấy tờ chung và bộ giấy tờ theo lộ trình × bậc học.

## Thành phần
- Tab Loại giấy tờ: tên, hướng dẫn, biểu mẫu Word tải về (tải lên / thay / tải xuống).
- Tab Bộ giấy tờ: ma trận lộ trình × bậc học, mỗi loại giấy tờ trong ô là Bắt buộc hoặc Tuỳ chọn (không có trong ô = không cần).

## Quy tắc
- Đổi bộ chỉ áp dụng cho hồ sơ tạo sau đó; hồ sơ đã tạo giữ bản sao.
- Biểu mẫu nằm trong bucket riêng tư, tải qua link có hạn.

## API (backend `/api/v1`)
- `GET/POST /admin/document-library/types`, `PATCH …/types/:id`
- `POST …/types/:id/form-upload-url`, `PUT …/types/:id/form`, `GET …/types/:id/form-url`
- `GET/PUT /admin/document-library/matrix`

## Mã nguồn
- `frontend/src/features/admin/dossiers/ui/document-library-view.tsx`
- `backend/src/modules/dossiers/`
