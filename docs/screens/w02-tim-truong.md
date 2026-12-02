# Tìm trường

- **Đường dẫn:** `/truong-nganh`
- **Quyền:** Công khai
- **Mục đích:** Danh sách trường có bộ lọc, sắp xếp, phân trang.

## Thành phần
- Ô tìm theo tên (VI/KO/EN).
- Bộ lọc: khu vực, loại chương trình (tiếng/chuyên ngành), top tier, bậc học, ngành, mức học phí/năm, TOPIK.
- Sắp xếp: Phù hợp nhất, Top tier, Học phí ↑↓, TOPIK ↑↓, Tên A–Z.
- Lưới thẻ trường 12/trang; mỗi thẻ có ♡ yêu thích và nút So sánh.
- Mobile: bộ lọc mở dạng ngăn kéo.

## Quy tắc
- URL là trạng thái: lọc/sắp xếp/trang nằm trên URL, Back/Forward khôi phục đúng.
- Đổi bộ lọc → về trang 1.
- Học phí so theo "quy đổi /năm" (khoá 10 tuần ×4, học kỳ ×2).
- Từ khoá được ghi SCHOOL_SEARCH (debounce 1,2s) để Dashboard tính "trường được tìm nhiều".

## API (backend `/api/v1`)
- `GET /public/schools`
- `GET /public/school-filters`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/truong-nganh/page.tsx`
- `frontend/src/features/schools/ui/finder/`
- `frontend/src/features/schools/domain/school-filters.ts`
