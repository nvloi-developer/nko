# Nhật ký thao tác

- **Đường dẫn:** `/admin/audit-logs`
- **Quyền:** `audit_log:read`
- **Mục đích:** Ai làm gì, lúc nào, trước/sau ra sao.

## Thành phần
- Lọc: người thao tác, màn, hành động, khoảng ngày.
- Ngăn chi tiết: IP, bảng trước → sau.

## Quy tắc
- Chỉ thêm, không sửa/xoá; ghi trong cùng transaction với thao tác.
- Không lưu mật khẩu/token.

## API (backend `/api/v1`)
- `GET /admin/audit-logs`

## Mã nguồn
- `frontend/src/features/admin/audit-logs/`
- `backend/src/modules/audit-logs/`
