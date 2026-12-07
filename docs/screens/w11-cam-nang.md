# Cẩm nang — danh sách và trang bài

- **Đường dẫn:** `/cam-nang` (`?chang=1..6`), `/cam-nang/[slug]`
- **Quyền:** Công khai (Lưu bài: khách lưu trên máy, học viên lưu tài khoản)
- **Mục đích:** Bài hướng dẫn theo 6 chặng hành trình du học, dẫn người đọc tới form tư vấn.

## Thành phần
- Danh sách: ô tìm kiếm có gợi ý, "Đọc tiếp" + "Bài đã lưu", tuyến tàu 6 ga (lọc theo chặng), "Bắt đầu từ đây" (bài ghim), chip loại bài có số lượng, lưới bài + "Xem thêm", "Được đọc nhiều tuần này", kệ "Kinh nghiệm chung", khối "Hỏi chuyên viên".
- Trang bài: thanh tiến độ đọc, Quay lại, breadcrumb theo chặng + tuyến mini, tác giả (nickname), Trả lời nhanh, mục lục từ H2, khối chèn (checklist, bảng chi phí ₩→VND, Kinh nghiệm NKO, thẻ trường, học bổng đếm ngược, FAQ, ảnh, YouTube, bảng), Lưu / Chia sẻ / cỡ chữ, "Bài này có hữu ích?", thẻ tác giả + "Hỏi {nickname}", Ga tiếp theo, Cùng loại bài.

## Quy tắc
- 6 chặng hard-code: 1 Tìm hiểu & chọn trường · 2 Chuẩn bị hồ sơ · 3 Visa & nhập cảnh · 4 Những ngày đầu ở Hàn · 5 Học tập & lên chuyên ngành · 6 Làm thêm, tốt nghiệp & sau du học. Nhãn ngắn trên tuyến tàu: Chọn trường · Hồ sơ · Visa · Ngày đầu · Lên chuyên ngành · Sau du học (ga 5 theo mockup — Ngọc chốt 07/12/2026).
- Bài không có bản dịch ở ngôn ngữ đang xem thì ẩn (không fallback). Chỉ bài Đã đăng mới hiện.
- Form từ bài: nguồn `BLOG_POST`, ghi `post_id` vào lịch sử quan tâm.

## API (backend `/api/v1`)
- `GET /public/posts`, `…/suggest`, `…/journey`, `…/cards`, `…/:slug`
- `POST /public/posts/:id/feedback`
- `GET /public/schools/:id/posts` (khối bài liên quan ở Chi tiết trường)

## Mã nguồn
- `frontend/src/app/[locale]/(site)/cam-nang/`
- `frontend/src/features/posts/`
- `backend/src/modules/posts/`
