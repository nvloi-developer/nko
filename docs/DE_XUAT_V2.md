# NKO — Đề xuất & backlog v2 (cập nhật 02/12/2026)

Những mục dưới đây **không làm ở v1**. Ghi lại để báo giá/lên kế hoạch sau khi khách duyệt v1. Khi một mục được chọn cho v2, chuyển vào MASTER_PROMPT (tăng phiên bản).

| # | Hạng mục | Lý do để v2 | Ghi chú kỹ thuật / chuẩn bị sẵn ở v1 |
|---|---|---|---|
| 1 | **Công cụ tính chi phí** | Cần dữ liệu học phí, KTX, chi phí sinh hoạt theo từng trường từ DB để tính riêng | DB v1 đã có `school_programs.annual_tuition_krw`, phí KTX, phí hồ sơ → v2 thêm tham số sinh hoạt theo thành phố |
| 2 | **Học bổng** (trang riêng) | Nội dung phức tạp, cần CMS bài viết | v1 đã có học bổng theo trường (`school_scholarships`) trên trang chi tiết |
| 3 | **Câu chuyện học viên / testimonial** | Cần CMS + sự đồng ý của học viên | — |
| 4 | **Cẩm nang / blog** | Cần trình soạn thảo rich text, định dạng phức tạp, SEO bài viết | v2 thêm module `posts` + permission `post:*` (cơ chế phân quyền v1 mở rộng được) |
| 5 | **Module Cấu hình website** (hotline, email, địa chỉ, số GP, link Zalo/Facebook/Kakao, giờ làm việc, số liệu hero) | v1 hard-code trong constants `SITE_CONTACT`, `FLOATING_CONTACTS`, `HERO_STATS` | v2: bảng `site_settings` + permission `setting:update`; component chỉ đổi nguồn dữ liệu, không đổi giao diện |
| 6 | **Nút nổi lấy từ cấu hình** | Phụ thuộc #5 | — |
| 7 | **Trợ lý AI** (nút + chat) | Chi phí API, cần kịch bản tư vấn | v1 bỏ hẳn nút |
| 8 | **Quên mật khẩu / email đặt lại** | Cần SMTP (Resend/Brevo/SMTP công ty) | Supabase Auth hỗ trợ sẵn khi có SMTP |
| 9 | **Email thông báo** (lead mới cho nhân viên, xác nhận cho học viên) | Cần SMTP | — |
| 10 | **Quản lý hồ sơ du học** (upload giấy tờ, tiến độ theo loại hồ sơ) | Phạm vi lớn | v1 đã lưu `profile_type` |
| 11 | **Đăng nhập Facebook / Zalo / KakaoTalk** | Ngoài phạm vi v1 | Supabase hỗ trợ Facebook/Kakao; Zalo cần tích hợp riêng |
| 12 | **Quiz "Đánh giá cơ hội đỗ"** | Cần công thức thật từ khách | — |
| 13 | **Hiển thị giá gói dịch vụ / chọn dịch vụ lẻ tính ₩** | Khách chưa chốt giá | Thêm cột giá bằng migration |
| 14 | **Hiển thị kênh tư vấn theo IP (VN/Hàn)** | Ngoài phạm vi | Dùng header `CF-IPCountry` của Cloudflare |
| 15 | **Thống kê nâng cao** (nguồn truy cập, chuyển đổi lead theo trang, theo ngôn ngữ, xuất báo cáo) | v1 chỉ số cơ bản | v1 đã lưu `analytics_events` đủ field (referrer, locale, device) → v2 chỉ thêm truy vấn + bảng tổng hợp ngày |
| 16 | **Xuất CSV** | Khách chỉ cần Excel | Thêm cài đặt `SpreadsheetExporter` |
| 17 | **Thanh toán** (VNPay/MoMo/Toss) | Ngoài phạm vi | — |
| 18 | **Giao diện CMS đa ngôn ngữ / dark mode cho CMS** | v1 CMS chỉ tiếng Việt, giao diện sáng | CMS v1 đã lấy chữ từ namespace `admin`, tokens có sẵn bản dark |
| 19 | **Tỉ giá KRW→VND tự động** | v1 hard-code `KRW_TO_VND_RATE` | v2 lấy tỉ giá theo ngày, cho admin sửa trong module Cấu hình |
| 20 | **Lưu danh sách so sánh vào tài khoản** | v1 lưu trên trình duyệt | Thêm bảng khi cần |
| 21 | **Bảo mật toàn hệ thống: Cloudflare Turnstile cho form lead/đăng nhập, Nginx reverse proxy, Cloudflare SSL/CDN** | v1 chỉ rate-limit API; chạy pm2 trên VPS | Ngọc chốt làm ở v2 cùng đợt bảo mật; cấu hình mẫu đã có trong skill `nko-deployment` |
