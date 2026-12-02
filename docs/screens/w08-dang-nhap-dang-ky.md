# Đăng nhập · Đăng ký · Chọn loại hồ sơ

- **Đường dẫn:** `/dang-nhap`, `/dang-ky`, `/dang-ky/chon-loai-ho-so`
- **Quyền:** Công khai
- **Mục đích:** Tài khoản học viên bằng email + mật khẩu hoặc Google (không OTP).

## Thành phần
- Đăng ký: họ tên, email, mật khẩu ≥ 8 ký tự, loại hồ sơ, đồng ý chính sách.
- Đăng nhập: email/mật khẩu, nút Google.
- Chọn loại hồ sơ: bắt buộc sau lần đăng nhập Google đầu tiên.

## Quy tắc
- Sau đăng nhập quay về trang `?next=` (chỉ đường dẫn nội bộ, chặn /admin).
- Tài khoản bị khoá → báo lỗi, không vào được.
- Chưa chọn loại hồ sơ → luôn bị đưa về màn chọn.

## API (backend `/api/v1`)
- Supabase Auth
- `GET /public/me`
- `POST /public/me/onboarding`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/dang-nhap/`
- `frontend/src/app/[locale]/(site)/dang-ky/`
- `frontend/src/app/auth/callback/route.ts`
- `frontend/src/features/auth/`
