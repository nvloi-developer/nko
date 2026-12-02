# Form Nhận tư vấn (dialog & khối nhúng)

- **Đường dẫn:** Trang chủ, Chi tiết trường, So sánh, Gói dịch vụ
- **Quyền:** Công khai
- **Mục đích:** Thu lead: họ tên, SĐT/Zalo, tuyến, bậc học, visa, đồng ý chính sách.

## Thành phần
- Trường đã chọn / gói đã chọn hiện sẵn.
- Checkbox đồng ý Chính sách bảo mật (NĐ 13/2023).

## Quy tắc
- SĐT chuẩn hoá về dạng +84.
- Cùng SĐT, lead còn Mới/Đã liên hệ, trong 7 ngày → gộp vào lead cũ (thêm "yêu cầu"), không tạo lead mới.
- Giới hạn 5 lần gửi / 10 phút / IP.
- Thông tin liên hệ được nhớ trên trình duyệt để lần sau điền sẵn.

## API (backend `/api/v1`)
- `POST /public/leads`

## Mã nguồn
- `frontend/src/features/leads/`
- `backend/src/modules/leads/`
