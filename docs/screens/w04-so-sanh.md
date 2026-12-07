# So sánh trường

- **Đường dẫn:** `/so-sanh-truong?schools=slug-a,slug-b,slug-c`
- **Quyền:** Công khai
- **Mục đích:** So sánh 2–3 trường theo từng tiêu chí.

## Thành phần
- Khay so sánh nổi ở cuối trang khi đã chọn trường.
- Bảng so sánh theo hàng tiêu chí, hàng tên trường dính khi cuộn, "Chỉ hiện điểm khác nhau", nhãn giá trị tốt nhất; ô chọn thêm trường (picker).
- Chưa đủ 2 trường: màn hướng dẫn 3 bước + "Chọn trường ngay" + chip thêm nhanh.
- Nút Nhận tư vấn cho các trường đang so sánh (nguồn `SCHOOL_COMPARE`).

## Quy tắc
- Tối thiểu 2, tối đa 3 trường; danh sách lưu trên trình duyệt.
- Link chia sẻ (slug trên URL `?schools=`): mở link thì danh sách trên máy được thay bằng **đủ** các trường trong link (sửa lỗi 07/12/2026: trước đó chỉ nạp trường cuối).
- Logo chữ khi trường chưa có logo: bỏ chữ chung ("Đại học", "University", "[Mẫu]"), 2 từ → 2 chữ đầu, 1 từ → chữ đầu + âm tiết sau (Yonsei → YS).

## API (backend `/api/v1`)
- `GET /public/schools/compare?slugs=…`
- `GET /public/schools/cards?ids=…` (làm mới tên theo ngôn ngữ)
- `GET /public/schools` (picker)

## Mã nguồn
- `frontend/src/app/[locale]/(site)/so-sanh-truong/page.tsx`
- `frontend/src/features/school-compare/`
- `frontend/src/shared/lib/format.ts (schoolInitials)`
