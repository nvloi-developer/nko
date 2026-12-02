# Trường yêu thích

- **Đường dẫn:** `/truong-yeu-thich`
- **Quyền:** Công khai (khách lưu trên trình duyệt, học viên lưu tài khoản)
- **Mục đích:** Danh sách trường đã bấm ⭐.

## Thành phần
- Lưới thẻ trường đã thích; trạng thái trống có nút đi Tìm trường.

## Quy tắc
- Khách: lưu localStorage. Đăng nhập: danh sách khách được gộp vào tài khoản một lần.
- Trang noindex.

## API (backend `/api/v1`)
- `GET/POST/DELETE /public/me/favorite-schools…`
- `POST /public/me/favorite-schools/merge`
- `GET /public/schools/cards`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/truong-yeu-thich/page.tsx`
- `frontend/src/features/favorites/`
