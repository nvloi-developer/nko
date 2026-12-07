# Form Nhận tư vấn (dialog & khối nhúng)

- **Đường dẫn:** Hộp thoại mở từ header, Hero và CTA cuối trang (trang chủ không còn khối form nhúng), Gói dịch vụ, Chi tiết trường, So sánh, bài Cẩm nang ("Hỏi {nickname}")
- **Quyền:** Công khai
- **Mục đích:** Thu lead: họ tên, SĐT/Zalo, loại hồ sơ, bậc học, visa, đồng ý chính sách.

## Thành phần
- Trường / gói / bài viết đã chọn hiện sẵn.
- Checkbox đồng ý Chính sách bảo mật.
- Màn cảm ơn sau khi gửi; gửi lại 1 bước nhờ thông tin đã nhớ.

## Quy tắc
- SĐT chuẩn hoá về dạng +84.
- Cùng SĐT, trong 7 ngày, lead còn mở (Mới · Đang liên hệ · Đã tư vấn · Đang cân nhắc · Chăm sóc dài hạn) → gộp vào lead cũ (thêm dòng "lịch sử quan tâm"), không tạo lead mới; thông báo nói rõ đã bổ sung vào yêu cầu trước.
- Nguồn: `HOME_HERO`, `SERVICE_PACKAGE`, `SCHOOL_DETAIL`, `SCHOOL_COMPARE`, `BLOG_POST` (kèm `post_id`). Lead từ bài không tự giao cho tác giả.
- Giới hạn 5 lần gửi / 10 phút / IP (cần Nginx chuyển IP thật khi lên VPS).
- Thông tin liên hệ được nhớ trên trình duyệt để lần sau điền sẵn.

## API (backend `/api/v1`)
- `POST /public/leads`

## Mã nguồn
- `frontend/src/features/leads/`
- `backend/src/modules/leads/`
