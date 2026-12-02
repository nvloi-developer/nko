# Tài khoản

- **Đường dẫn:** `/tai-khoan`
- **Quyền:** Học viên đã đăng nhập
- **Mục đích:** Sửa hồ sơ cá nhân.

## Thành phần
- Menu trái: Hồ sơ, Trường yêu thích (số lượng), Đăng xuất.
- Form: họ tên, SĐT, loại hồ sơ, ngôn ngữ ưa thích.

## Quy tắc
- Đổi ngôn ngữ ưa thích → website chuyển sang ngôn ngữ đó.
- v1 không có hồ sơ du học.

## API (backend `/api/v1`)
- `GET/PATCH /public/me`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/tai-khoan/page.tsx`
- `frontend/src/features/account/`
