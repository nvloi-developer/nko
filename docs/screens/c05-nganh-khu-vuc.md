# Ngành học · Khu vực

- **Đường dẫn:** `/admin/majors`, `/admin/regions`
- **Quyền:** `major:*`, `region:*`
- **Mục đích:** Danh mục dùng cho bộ lọc và form trường.

## Thành phần
- Bảng: mã, tên VI/KO/EN, số trường dùng, thứ tự, hoạt động.
- Dialog thêm/sửa.

## Quy tắc
- Mã ngành dạng kebab-case, mã khu vực dạng VIET_HOA.
- Seed 28 ngành và 13 khu vực (Seoul, Gyeonggi, Daegu, Busan, Incheon, Daejeon, Gwangju, Ulsan, Gangwon, Chungcheong, Jeolla, Jeju, Tỉnh khác); bộ lọc Tìm trường lấy khu vực đang bật từ bảng này.
- Không xoá được khi còn trường/chương trình dùng (tắt "hoạt động" thay vì xoá).

## API (backend `/api/v1`)
- `/admin/majors`, `/admin/regions` (CRUD)

## Mã nguồn
- `frontend/src/features/admin/catalog/`
- `backend/src/modules/catalog/`
