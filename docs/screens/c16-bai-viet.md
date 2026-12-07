# Bài viết Cẩm nang — danh sách và soạn bài

- **Đường dẫn:** `/admin/posts`, `/admin/posts/new`, `/admin/posts/[id]`
- **Quyền:** `post:read/create/update/delete`; duyệt, hẹn giờ, trả lại, lưu trữ, ghim: chỉ super_admin
- **Mục đích:** Viết, duyệt và đăng bài Cẩm nang.

## Thành phần
- Danh sách: tab Chờ duyệt · Nháp · Trả lại · Hẹn giờ · Đã đăng · Lưu trữ có số lượng; tìm tiêu đề, lọc loại bài; banner "N bài chờ bạn duyệt" + chỉ số 30 ngày cho super_admin.
- Soạn bài: tab VI/KO/EN, tiêu đề (70 ký tự), tóm tắt (160), 3 ý trả lời nhanh, trình soạn thảo Tiptap + khối chèn, xem trước Google, chặng (nhiều, 1 chặng chính) hoặc Kinh nghiệm chung, loại bài, ảnh bìa, trường liên quan, đường dẫn.
- Nút "Hồ sơ tác giả của tôi" ở đầu CMS: nickname, vai trò hiển thị, số năm kinh nghiệm, ảnh đại diện.

## Quy tắc
- Admin: Lưu nháp → Gửi duyệt; chỉ thấy bài của mình. super_admin: Duyệt và đăng ngay / Hẹn giờ / Trả lại (bắt buộc ghi chú); tự viết thì đăng thẳng hoặc hẹn giờ.
- Sửa bài đã đăng → bản sửa chờ duyệt, bản cũ vẫn hiển thị tới khi duyệt.
- VI bắt buộc, KO/EN tuỳ chọn.
- Đăng / sửa làm mới trang Cẩm nang và trang chủ (revalidate tag).

## API (backend `/api/v1`)
- `GET /admin/posts[/:id]`, `…/options`
- `POST /admin/posts`, `PUT/DELETE …/:id`, `DELETE …/:id/revision`
- `POST …/:id/approve|schedule|unschedule|return|archive|restore`, `PATCH …/:id/pin` (super_admin)
- `GET/PATCH /admin/author-profile`

## Mã nguồn
- `frontend/src/app/admin/(panel)/posts/`
- `frontend/src/features/admin/posts/`
- `backend/src/modules/posts/`
