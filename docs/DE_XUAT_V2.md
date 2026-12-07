# NKO — Đề xuất & backlog v2 (cập nhật 07/12/2026)

Những mục dưới đây **không làm ở v1**. Ghi lại để báo giá/lên kế hoạch sau khi khách duyệt v1. Khi một mục được chọn, chuyển vào MASTER_PROMPT (tăng phiên bản).

## Đã chuyển vào v1 (không còn trong backlog)
| Hạng mục cũ | Vào v1 lúc | Ghi chú |
|---|---|---|
| #4 Cẩm nang / blog | v1.0 — 06/12/2026 | MASTER_PROMPT §2.9, module `posts`, quyền `post:*` |
| #2 Học bổng (trang riêng), #3 Câu chuyện học viên | v1.0 | Thành **loại bài** trong Cẩm nang (testimonial có ảnh/đồng ý của học viên vẫn ở v2, xem #3) |
| #10 Quản lý hồ sơ du học | v1.1 — 05/12/2026 | MASTER_PROMPT §2.10 + CMS Hồ sơ du học, Cấu hình hồ sơ |
| #9 Email thông báo (một phần) | v1.1 | Chỉ email trạng thái hồ sơ cho học viên (tiếng Việt, qua SMTP). Email báo lead mới cho nhân viên vẫn ở v2 |
| Nhập lead tay, lead nhiều trạng thái, giao người phụ trách | v1.1 | CMS Lead |

## Backlog v2
| # | Hạng mục | Lý do để v2 | Ghi chú kỹ thuật / chuẩn bị sẵn ở v1 |
|---|---|---|---|
| 1 | **Công cụ tính chi phí** | Cần dữ liệu học phí, KTX, chi phí sinh hoạt theo từng trường từ DB để tính riêng | DB v1 đã có `school_programs.annual_tuition_krw`, phí KTX, phí hồ sơ → v2 thêm tham số sinh hoạt theo thành phố |
| 3 | **Testimonial học viên** (ảnh, video, khối trên trang chủ) | Cần sự đồng ý của học viên | Câu chuyện dạng bài viết đã có trong Cẩm nang |
| 5 | **Module Cấu hình website** (hotline, email, địa chỉ, số GP, link Zalo/Facebook/Kakao, giờ làm việc, số liệu hero) | v1 hard-code trong constants `SITE_CONTACT`, `FLOATING_CONTACTS`, `HERO_STATS` | ❓ Ngọc đang cân nhắc đưa vào v1. Bảng `site_settings` + permission `setting:update`; component chỉ đổi nguồn dữ liệu |
| 6 | **Nút nổi lấy từ cấu hình** | Phụ thuộc #5 | — |
| 7 | **Trợ lý AI** (nút + chat) | Chi phí API, cần kịch bản tư vấn | v1 bỏ hẳn nút |
| 8 | **Quên mật khẩu + xác thực email bằng OTP** | Cần SMTP công ty | ❓ Ngọc đang cân nhắc đưa vào v1. Supabase Auth có sẵn email OTP / reset khi cấu hình SMTP; backend đã có SMTP cho email hồ sơ |
| 9 | **Email báo lead mới cho nhân viên, xác nhận cho người gửi form** | Cần SMTP | Dùng lại hàng đợi `email_outbox` |
| 11 | **Đăng nhập Facebook / Zalo / KakaoTalk** | Ngoài phạm vi v1 | Supabase hỗ trợ Facebook/Kakao; Zalo cần tích hợp riêng |
| 12 | **Quiz "Đánh giá cơ hội đỗ"** | Cần công thức thật từ khách | — |
| 13 | **Hiển thị giá gói dịch vụ / chọn dịch vụ lẻ tính ₩** | Khách chưa chốt giá | Thêm cột giá bằng migration |
| 14 | **Hiển thị kênh tư vấn theo IP (VN/Hàn)** | Ngoài phạm vi | Dùng header `CF-IPCountry` của Cloudflare |
| 15 | **Thống kê nâng cao** (nguồn truy cập, chuyển đổi lead theo trang, theo ngôn ngữ, xuất báo cáo) | v1 chỉ số cơ bản | `analytics_events` đã đủ field → v2 thêm truy vấn + bảng tổng hợp ngày |
| 16 | **Xuất CSV** | Khách chỉ cần Excel | Thêm cài đặt `SpreadsheetExporter` |
| 17 | **Thanh toán** (VNPay/MoMo/Toss) | Ngoài phạm vi | Hồ sơ v1 chỉ có cờ "Đã thanh toán", không lưu số tiền |
| 18 | **Giao diện CMS đa ngôn ngữ / dark mode cho CMS** | v1 CMS chỉ tiếng Việt, giao diện sáng | CMS đã lấy chữ từ namespace `admin`, tokens có sẵn bản dark |
| 19 | **Tỉ giá KRW→VND tự động** | v1 hard-code `KRW_TO_VND_RATE` | Lấy tỉ giá theo ngày, cho admin sửa trong module Cấu hình |
| 20 | **Lưu danh sách so sánh vào tài khoản** | v1 lưu trên trình duyệt | Thêm bảng khi cần |
| 21 | **Bảo mật toàn hệ thống: Cloudflare Turnstile cho form lead/đăng nhập, Nginx reverse proxy, Cloudflare SSL/CDN** | v1 chỉ rate-limit API; chạy pm2 trên VPS | Ngọc chốt làm ở v2; cấu hình mẫu trong skill `nko-deployment` |
| 22 | **Cẩm nang mở rộng**: bình luận, thích, trang tác giả, series, newsletter, tìm kiếm toàn văn | Ngoài phạm vi Cẩm nang v1.0 | — |
| 23 | **Chặng hành trình Cẩm nang sửa được trong CMS** | v1 hard-code 6 chặng (`POST_STAGES`), khách gửi danh sách thật sau go-live | Bảng `post_stages` đã lưu số chặng → v2 thêm bảng danh mục chặng |
| 24 | **Hồ sơ du học mở rộng**: phụ huynh xem hồ sơ, thông báo trong app, sổ giữ giấy tờ gốc + nhắc hạn giấy tờ, biểu mẫu riêng theo từng trường | Ngọc chốt để ngoài hệ thống ở v1 | Thư viện giấy tờ v1 là một bộ chung theo lộ trình × bậc học |
