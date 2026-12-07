# Phân quyền

- **Đường dẫn:** `/admin/admins/[id]/permissions`
- **Quyền:** Chỉ super_admin
- **Mục đích:** Ma trận quyền theo màn × hành động cho một admin.

## Thành phần
- Hàng = màn, cột = Xem/Thêm/Sửa/Xoá/Xuất; ô "Tất cả" theo hàng và theo cột.
- 11 hàng, 35 quyền: Dashboard (xem) · Trường · Ngành · Khu vực · Gói dịch vụ · Bài viết Cẩm nang (xem/thêm/sửa/xoá) · Lead (xem/thêm/sửa/xuất) · Hồ sơ du học (xem/thêm/sửa/xuất) · Học viên (xem/sửa/xuất) · Nhật ký (xem) · Cấu hình website (xem/sửa).
- Các màn chỉ super_admin (Quản trị viên, Phân quyền, Trạng thái hồ sơ, Thư viện giấy tờ, Loại bài) không có trong ma trận.

## Quy tắc
- Tick quyền bất kỳ tự tick Xem; bỏ Xem bỏ cả hàng.
- Bỏ Xem → màn biến khỏi menu và vào bằng URL sẽ thấy 403.
- Hiệu lực ở request tiếp theo (cache quyền ≤ 30 giây), ghi nhật ký PERMISSION_CHANGE.

## API (backend `/api/v1`)
- `GET /admin/permissions`
- `PUT /admin/admins/:id/permissions`

## Mã nguồn
- `frontend/src/features/admin/admins/ui/permissions-view.tsx`
- `frontend/src/features/admin/shared/domain/permission-matrix.ts`
