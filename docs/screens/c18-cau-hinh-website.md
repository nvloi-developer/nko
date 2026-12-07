# Cấu hình website

- **Đường dẫn:** `/admin/site-settings`
- **Quyền:** `setting:read`, `setting:update` (super_admin cấp cho admin)
- **Mục đích:** Sửa thông tin liên hệ, mạng xã hội và con số hiển thị trên website mà không cần sửa code.

## Thành phần
- Thông tin liên hệ: hotline, email, giờ làm việc, địa chỉ, số giấy phép.
- Mạng xã hội + nút nổi: Facebook, Zalo, Kakao, Messenger (để trống = ẩn).
- 4 con số ở Hero và 4 con số ở dải số liệu (chỉ giá trị).
- Khung xem trước.

## Quy tắc
- Một bản dùng chung cho 3 ngôn ngữ; nhãn con số cố định trong file i18n.
- Link chỉ nhận `https://`; giá trị con số tối đa 12 ký tự.
- Mỗi lần lưu ghi nhật ký và làm mới website (revalidate tag).

## API (backend `/api/v1`)
- `GET /public/site-settings`
- `GET/PUT /admin/site-settings`

## Mã nguồn
- `frontend/src/app/admin/(panel)/site-settings/page.tsx`
- `frontend/src/features/admin/site-settings/`
- `frontend/src/features/site-settings/`
- `backend/src/modules/site-settings/`
