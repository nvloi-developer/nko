# Trường — danh sách

- **Đường dẫn:** `/admin/schools`
- **Quyền:** `school:read` (nút theo `school:create|update|delete`)
- **Mục đích:** Quản lý danh sách trường.

## Thành phần
- Tìm theo tên VI/KO/EN, slug; lọc khu vực, top tier (gồm "Chưa xếp hạng"), trạng thái, nổi bật.
- Cột: Trường (tên, tên Hàn, slug), Khu vực, Top tier, Số chương trình, Nổi bật (thứ tự), Trạng thái, Cập nhật, Thao tác.
- Bấm dòng → màn sửa/xem.

## Quy tắc
- Bộ lọc nằm trên URL.
- Bật nổi bật tự gán thứ tự trống nhỏ nhất 1–6; đủ 6 trường thì báo lỗi.
- Xoá = xoá mềm (ẩn khỏi website), luôn hỏi xác nhận, ghi nhật ký.

## API (backend `/api/v1`)
- `GET /admin/schools`
- `PATCH /admin/schools/:id/featured`
- `DELETE /admin/schools/:id`

## Mã nguồn
- `frontend/src/app/admin/(panel)/schools/page.tsx`
- `frontend/src/features/admin/schools/ui/schools-view.tsx`
