# Chi tiết trường

- **Đường dẫn:** `/truong-nganh/[slug]`
- **Quyền:** Công khai (chỉ trường Đã đăng)
- **Mục đích:** Toàn bộ thông tin một trường và form tư vấn gắn với trường.

## Thành phần
- Hero: ảnh bìa, logo, top tier, loại trường, thành phố, tên Hàn, năm thành lập, website; nút Quay lại, ⭐ yêu thích, So sánh.
- Dải số liệu nhanh: học phí từ, TOPIK, số SV, SV quốc tế, KTX, kỳ nhập học.
- Tab: Tổng quan · Chương trình · Tuyển sinh · Học bổng · KTX & chi phí · Ảnh · Vị trí · Trường tương tự (tab không có dữ liệu thì ẩn).
- Cột phải: form tư vấn (nguồn `SCHOOL_DETAIL`); mobile: nút CTA dính đáy.
- Khối "Bài viết liên quan" (v1.0): bài Cẩm nang đã gắn trường này; không có bài thì ẩn.
- Logo chữ khi trường chưa có logo: theo `schoolInitials` (Yonsei → YS).

## Quy tắc
- Tab là tab thật (không phải anchor), tab đang mở nằm trên URL `?tab=`.
- Nút Quay lại về đúng trang trước (giữ bộ lọc Tìm trường).
- SEO: title/description từ CMS, JSON-LD CollegeOrUniversity, hreflang 3 ngôn ngữ.
- Ghi SCHOOL_VIEW.

## API (backend `/api/v1`)
- `GET /public/schools/:slug`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/truong-nganh/[slug]/page.tsx`
- `frontend/src/features/schools/ui/detail/`
- `frontend/src/features/schools/domain/school-detail.ts`
