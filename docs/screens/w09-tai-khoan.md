# Tài khoản

- **Đường dẫn:** `/tai-khoan` (`?tab=ho-so`, `?tab=da-luu`)
- **Quyền:** Học viên đã đăng nhập
- **Mục đích:** Sửa hồ sơ cá nhân, theo dõi hồ sơ du học, xem bài đã lưu.

## Thành phần
- Menu trái: Hồ sơ cá nhân · Hồ sơ du học · Bài đã lưu · Trường yêu thích (số lượng) · Đăng xuất.
- Hồ sơ cá nhân: họ tên, SĐT, loại hồ sơ, ngôn ngữ ưa thích.
- Hồ sơ du học (v1.1): trạng thái hiện tại, giai đoạn, tư vấn viên, toàn bộ các bước của lộ trình, lịch sử; giấy tờ (tải lên, tải biểu mẫu, lời nhắn khi NKO yêu cầu bổ sung); link "Đọc hướng dẫn" khi trạng thái có bài Cẩm nang.
- Bài đã lưu (v1.0): bài Cẩm nang đã bấm Lưu.

## Quy tắc
- Đổi ngôn ngữ ưa thích → website chuyển sang ngôn ngữ đó.
- Tab Hồ sơ du học chỉ hiện khi NKO đã tạo hồ sơ với đúng email tài khoản (tự liên kết khi đăng nhập).
- Tải giấy tờ: tick đồng ý điều khoản một lần; PDF/JPG/PNG/WEBP ≤ 10 MB, bucket riêng tư, link xem 60 giây.

## API (backend `/api/v1`)
- `GET/PATCH /public/me`
- `GET /public/me/dossiers[/:id]`, `POST …/:id/consent`, `POST …/documents/:docId/upload-url|files`, `GET …/form-url`, `GET …/files/:fileId/url`
- `GET /public/me/saved-posts[/ids]`, `PUT/DELETE /public/me/saved-posts/:postId`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/tai-khoan/page.tsx`
- `frontend/src/features/account/`
- `backend/src/modules/dossiers/ (public/me/dossiers)`
- `backend/src/modules/posts/ (saved-posts)`
