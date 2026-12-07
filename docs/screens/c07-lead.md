# Lead tư vấn

- **Đường dẫn:** `/admin/leads`
- **Quyền:** `lead:read`, `lead:create`, `lead:update`, `lead:export`; giao người phụ trách: chỉ super_admin
- **Mục đích:** Chăm sóc yêu cầu tư vấn tới khi tạo hồ sơ du học.

## Thành phần
- Tab Đang chăm sóc / Hôm nay / Quá hẹn / Chưa giao (super_admin) có số lượng; chip trạng thái; tìm tên/SĐT; lọc nâng cao (tuyến, nguồn, người phụ trách, khoảng ngày).
- Bảng có STT và gợi ý hạn liên hệ dưới ô.
- Ngăn chi tiết trượt từ phải: thông tin, đổi trạng thái, hẹn ngày liên hệ, nhật ký liên hệ (gọi, Zalo, gặp, email, ghi chú), lịch sử quan tâm (các yêu cầu đã gộp), ghi chú nội bộ.
- Thêm lead nhập tay (Hotline, đến văn phòng, giới thiệu, Facebook, Zalo, khác).
- Nút **Tạo hồ sơ** (hộp thoại xem trước).
- Xuất Excel theo bộ lọc.

## Quy tắc
- 6 trạng thái: Mới · Đang liên hệ · Đã tư vấn · Đang cân nhắc (bắt buộc hẹn ngày) · Chăm sóc dài hạn (bắt buộc hẹn ngày) · Không thành (bắt buộc lý do). `CONVERTED` chỉ đặt qua Tạo hồ sơ → lead rời màn Lead, hồ sơ hiện ở màn Hồ sơ du học.
- Admin chỉ thấy lead được giao; super_admin thấy tất cả.
- Hai người sửa cùng lúc → báo dữ liệu đã thay đổi, tải lại.
- Mọi thao tác ghi nhật ký; xuất Excel ghi EXPORT.

## API (backend `/api/v1`)
- `GET /admin/leads[/:id]`, `GET /admin/leads/summary`
- `POST /admin/leads` (nhập tay)
- `PATCH …/:id/status`, `…/next-contact`, `…/note`, `…/assignee` (super_admin)
- `POST …/:id/activities`
- `GET /admin/leads/export`
- `GET /admin/dossiers/conversion-preview`, `POST /admin/dossiers` (Tạo hồ sơ)

## Mã nguồn
- `frontend/src/features/admin/leads/`
- `backend/src/modules/leads/`
