# Loại bài & chặng

- **Đường dẫn:** `/admin/post-categories`
- **Quyền:** Xem: `post:read`; thêm / sửa / xoá: chỉ super_admin
- **Mục đích:** Quản lý loại bài Cẩm nang và xem số bài mỗi chặng.

## Thành phần
- Bảng loại bài + bản dịch VI/KO/EN, số bài mỗi loại.
- 6 chặng (hard-code, chỉ xem) kèm số bài mỗi chặng.

## Quy tắc
- Seed 4 loại: Hướng dẫn, Học bổng, Chi phí, Câu chuyện học viên.
- Loại đang có bài thì không xoá được.

## API (backend `/api/v1`)
- `GET /admin/post-categories`, `GET …/overview` (super_admin)
- `POST /admin/post-categories`, `PUT/DELETE …/:id` (super_admin)

## Mã nguồn
- `frontend/src/app/admin/(panel)/post-categories/page.tsx`
- `frontend/src/features/admin/posts/`
- `backend/src/modules/posts/`
