# Dashboard

- **Đường dẫn:** `/admin`
- **Quyền:** `dashboard:read`; tab Tư vấn & hồ sơ: chỉ super_admin
- **Mục đích:** Số liệu nhanh cho quản lý.

## Thành phần
- Tab Truy cập: chọn Hôm nay / 7 ngày / 30 ngày; KPI kèm % so với kỳ trước; biểu đồ 30 ngày; Top 5 trường được tìm nhiều.
- Tab Tư vấn & hồ sơ (v1.1): lead chưa giao / quá hạn, tỉ lệ lead → hồ sơ, hồ sơ đang mở / đứng yên, tỉ lệ thành công (rút hồ sơ tính riêng), phễu lead, hồ sơ theo giai đoạn, bảng tư vấn viên + nút Bàn giao, hồ sơ đứng yên lâu nhất.

## Quy tắc
- Tính theo giờ Việt Nam; loại bot và trang /admin.
- Bàn giao chuyển toàn bộ lead mở + hồ sơ đang mở của một tư vấn viên sang người khác, ghi nhật ký.

## API (backend `/api/v1`)
- `GET /admin/dashboard/summary|trend|top-searched-schools`
- `GET /admin/sales/dashboard`, `GET /admin/sales/workload/:id`, `POST /admin/sales/handover`

## Mã nguồn
- `frontend/src/features/admin/dashboard/`
- `backend/src/modules/analytics/`
- `backend/src/modules/dossiers/ (sales)`
