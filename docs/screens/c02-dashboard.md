# Dashboard

- **Đường dẫn:** `/admin`
- **Quyền:** `dashboard:read`
- **Mục đích:** Số liệu nhanh cho quản lý.

## Thành phần
- Chọn khoảng: Hôm nay / 7 ngày / 30 ngày.
- KPI: lượt xem, lead mới, … kèm % so với kỳ trước cùng độ dài.
- Biểu đồ 30 ngày.
- Top 5 trường được tìm nhiều.

## Quy tắc
- Tính theo giờ Việt Nam; loại bot và trang /admin.

## API (backend `/api/v1`)
- `GET /admin/dashboard/summary|trend|top-searched-schools`

## Mã nguồn
- `frontend/src/features/admin/dashboard/`
- `backend/src/modules/analytics/`
