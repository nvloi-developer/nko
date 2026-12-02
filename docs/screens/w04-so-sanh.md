# So sánh trường

- **Đường dẫn:** `/so-sanh-truong?ids=…`
- **Quyền:** Công khai
- **Mục đích:** So sánh 2–3 trường theo từng tiêu chí.

## Thành phần
- Khay so sánh nổi ở cuối trang khi đã chọn trường.
- Bảng so sánh theo hàng tiêu chí; ô chọn thêm trường (picker).
- Nút Nhận tư vấn cho các trường đang so sánh (nguồn `SCHOOL_COMPARE`).

## Quy tắc
- Tối thiểu 2, tối đa 3 trường; danh sách lưu trên trình duyệt.
- Link so sánh chia sẻ được (ids trên URL).

## API (backend `/api/v1`)
- `GET /public/schools/compare`
- `GET /public/schools` (picker)

## Mã nguồn
- `frontend/src/app/[locale]/(site)/so-sanh-truong/page.tsx`
- `frontend/src/features/school-compare/`
