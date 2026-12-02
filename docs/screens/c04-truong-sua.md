# Trường — thêm / sửa / xem

- **Đường dẫn:** `/admin/schools/new`, `/admin/schools/[id]`
- **Quyền:** `school:create` (thêm), `school:update` (sửa), chỉ `school:read` → chế độ Chỉ xem
- **Mục đích:** Nhập toàn bộ nội dung một trường trong 5 tab, lưu một lần.

## Thành phần
- Tab **Thông tin chung**: Định danh (slug, tên Hàn, khu vực, thành phố, địa chỉ, Google Maps, website) · Phân loại & số liệu (top tier, loại trường, năm thành lập, phí hồ sơ, số SV, SV quốc tế, KTX + phí) · Hiển thị (trạng thái, nổi bật + thứ tự) · Logo & ảnh bìa.
- Tab **Nội dung & bản dịch**: VI/KO/EN — tên, mô tả ngắn, tổng quan, thế mạnh, tuyển sinh, KTX, SEO.
- Tab **Chương trình đào tạo**: bảng + dialog (bậc, ngành, học phí & kỳ tính, quy đổi /năm, TOPIK, thời gian, kỳ nhập học, ngôn ngữ, hoạt động, tên hiển thị & ghi chú 3 ngôn ngữ).
- Tab **Học bổng**: danh sách kéo thả + dialog (tên, điều kiện, quyền lợi, % giảm).
- Tab **Ảnh**: kéo thả nhiều ảnh, chú thích = alt text, kéo để sắp xếp.
- Nút: Huỷ · Lưu nháp · Lưu & đăng (trường Lưu trữ: nút Lưu) · Xem trên website (khi đã đăng).

## Quy tắc
- Slug tự sinh từ tên tiếng Việt cho tới khi sửa tay.
- Tiếng Việt bắt buộc; KO/EN trống thì website dùng bản VI. Chấm cam = thiếu bản dịch, chấm đỏ = tab có lỗi.
- Hệ tiếng (Học tiếng Hàn) không chọn ngành. Chương trình không đặt tên → tự đặt "Bậc – Ngành".
- Ảnh tự thu nhỏ ≤ 1920px (WebP), ≤ 5MB, tải thẳng lên Supabase Storage bằng URL ký từ backend.
- Rời trang khi chưa lưu → trình duyệt cảnh báo.
- Lưu cả trường trong 1 transaction + ghi nhật ký trước/sau; website làm mới ngay.

## API (backend `/api/v1`)
- `GET/POST/PATCH /admin/schools[/:id]`
- `GET /admin/regions`, `GET /admin/majors`
- `POST /admin/uploads/signed-url`

## Mã nguồn
- `frontend/src/app/admin/(panel)/schools/`
- `frontend/src/features/admin/schools/`
- `backend/src/modules/schools/`
