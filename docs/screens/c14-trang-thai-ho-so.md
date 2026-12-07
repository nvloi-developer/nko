# Cấu hình hồ sơ → Trạng thái

- **Đường dẫn:** `/admin/dossier-statuses`
- **Quyền:** Chỉ super_admin (admin chỉ đọc danh sách để dùng ở màn Hồ sơ)
- **Mục đích:** Cấu hình các bước của 2 lộ trình hồ sơ.

## Thành phần
- Danh sách trạng thái kéo thả thứ tự, nhóm theo giai đoạn A–G; tick lộ trình *Du học từ VN* / *Lên chuyên ngành* dùng trạng thái nào.
- Hộp thoại sửa: tên, giai đoạn, bắt buộc gọi trước, bật email + sửa mẫu (chèn biến), loại kết thúc (thành công / không thành công), bài hướng dẫn Cẩm nang.
- Mẫu email cho cờ Yêu cầu bổ sung, Tạm hoãn, Đã rút.

## Quy tắc
- Trạng thái đã dùng chỉ ẩn, không xoá.
- Mỗi lộ trình cần ≥ 1 kết thúc thành công và ≥ 1 kết thúc không thành công.
- Trạng thái đầu tiên của lộ trình là điểm bắt đầu của hồ sơ mới.

## API (backend `/api/v1`)
- `GET/POST /admin/dossier-statuses`, `PATCH/DELETE …/:id`, `PUT …/order`
- `GET …/templates`, `PATCH …/templates/:key`

## Mã nguồn
- `frontend/src/features/admin/dossiers/ui/status-config-view.tsx`
- `backend/src/modules/dossiers/`
