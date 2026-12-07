# Hồ sơ du học — danh sách và chi tiết

- **Đường dẫn:** `/admin/dossiers`, `/admin/dossiers/[id]`
- **Quyền:** `dossier:read`, `dossier:create`, `dossier:update`, `dossier:export`; đổi phụ trách: chỉ super_admin
- **Mục đích:** Theo dõi hồ sơ từ lúc tạo tới khi nhập học hoặc kết thúc.

## Thành phần
- Danh sách: banner việc cần làm, tab Đang xử lý / Yêu cầu bổ sung / Tạm hoãn / Quá 7 ngày / Đã đóng có số lượng, chip giai đoạn A–G, lọc lộ trình / trạng thái / kỳ nhập học, gợi ý "Đứng yên N ngày", xuất Excel.
- Chi tiết: thanh bên trái có số lượng; **Tiến độ** (chuyển trạng thái, nhảy cóc được, quay lại phải ghi lý do, bước "gọi trước" bắt buộc tick đã gọi, Hoàn tác trong 5 phút); **Giấy tờ** (xem, tải thay học viên, Đạt / Yêu cầu bổ sung, thêm giấy tờ ngoài bộ); Lịch sử; Ghi chú nội bộ; Thông tin học viên (liên kết tài khoản web).
- Cờ Yêu cầu bổ sung / Tạm hoãn, cờ Đã thanh toán (phí dịch vụ NKO, không ghi số tiền); Học viên rút hồ sơ (cần lý do); Bị từ chối / Trượt visa → tạo hồ sơ mới liên kết.

## Quy tắc
- Admin chỉ thấy hồ sơ được giao; super_admin thấy tất cả.
- Email trạng thái tiếng Việt gửi sau 5 phút (chờ hoàn tác); chưa cấu hình SMTP thì nằm trong `email_outbox`.
- Hồ sơ mới liên kết: hồ sơ cũ đóng "Kết thúc không thành công", hồ sơ mới bắt đầu từ trạng thái đầu, sao chép thông tin học viên, phụ trách, giấy tờ Đạt, cờ đã thanh toán.
- Mở file giấy tờ ghi `file_access_logs`; link xem 60 giây.

## API (backend `/api/v1`)
- `GET /admin/dossiers[/:id]`, `…/summary`, `…/export`
- `POST /admin/dossiers`, `PATCH …/:id`, `POST …/:id/status|undo|flags|withdraw|relink|notes`
- `PATCH …/:id/assignee` (super_admin), `PATCH …/:id/student`
- `POST …/:id/documents`, `…/documents/:docId/review|upload-url|files`, `GET …/files/:fileId/url`

## Mã nguồn
- `frontend/src/app/admin/(panel)/dossiers/`
- `frontend/src/features/admin/dossiers/`
- `backend/src/modules/dossiers/`
