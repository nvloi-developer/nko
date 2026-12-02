# Tài liệu màn hình nko.vn v1

Mỗi file mô tả một màn: đường dẫn, quyền, thành phần, quy tắc nghiệp vụ, API và vị trí mã nguồn. Giao diện theo mockup v1.3.0 "Đêm Seoul".

## Website

| Màn | Đường dẫn | Quyền |
|---|---|---|
| [Trang chủ](w01-trang-chu.md) | `/` (`/ko`, `/en`) | Công khai |
| [Tìm trường](w02-tim-truong.md) | `/truong-nganh` | Công khai |
| [Chi tiết trường](w03-chi-tiet-truong.md) | `/truong-nganh/[slug]` | Công khai (chỉ trường Đã đăng) |
| [So sánh trường](w04-so-sanh.md) | `/so-sanh-truong?ids=…` | Công khai |
| [Trường yêu thích](w05-yeu-thich.md) | `/truong-yeu-thich` | Công khai (khách lưu trên trình duyệt, học viên lưu tài khoản) |
| [Gói dịch vụ](w06-goi-dich-vu.md) | `/goi-dich-vu/du-hoc-tu-vn`, `/goi-dich-vu/len-chuyen-nganh` | Công khai |
| [Form Nhận tư vấn (dialog & khối nhúng)](w07-form-tu-van.md) | Trang chủ, Chi tiết trường, So sánh, Gói dịch vụ | Công khai |
| [Đăng nhập · Đăng ký · Chọn loại hồ sơ](w08-dang-nhap-dang-ky.md) | `/dang-nhap`, `/dang-ky`, `/dang-ky/chon-loai-ho-so` | Công khai |
| [Tài khoản](w09-tai-khoan.md) | `/tai-khoan` | Học viên đã đăng nhập |
| [Chính sách bảo mật · Trang 404](w10-chinh-sach-404.md) | `/chinh-sach-bao-mat`, mọi đường dẫn sai | Công khai |

## CMS

| Màn | Đường dẫn | Quyền |
|---|---|---|
| [Đăng nhập CMS](c01-dang-nhap-cms.md) | `/admin/login` | Công khai |
| [Dashboard](c02-dashboard.md) | `/admin` | `dashboard:read` |
| [Trường — danh sách](c03-truong-danh-sach.md) | `/admin/schools` | `school:read` (nút theo `school:create|update|delete`) |
| [Trường — thêm / sửa / xem](c04-truong-sua.md) | `/admin/schools/new`, `/admin/schools/[id]` | `school:create` (thêm), `school:update` (sửa), chỉ `school:read` → chế độ Chỉ xem |
| [Ngành học · Khu vực](c05-nganh-khu-vuc.md) | `/admin/majors`, `/admin/regions` | `major:*`, `region:*` |
| [Gói dịch vụ](c06-goi-dich-vu.md) | `/admin/service-packages` | `service_package:*` |
| [Lead tư vấn](c07-lead.md) | `/admin/leads` | `lead:read`, `lead:update`, `lead:export` |
| [Học viên](c08-hoc-vien.md) | `/admin/students` | `student:read`, `student:update`, `student:export` |
| [Nhật ký thao tác](c09-nhat-ky.md) | `/admin/audit-logs` | `audit_log:read` |
| [Quản trị viên](c10-quan-tri-vien.md) | `/admin/admins` | Chỉ super_admin |
| [Phân quyền](c11-phan-quyen.md) | `/admin/admins/[id]/permissions` | Chỉ super_admin |
| [Không có quyền (403)](c12-403.md) | Bất kỳ màn CMS nào không có quyền Xem | — |

## Quy ước chung

- Website 3 ngôn ngữ (vi mặc định, `/ko`, `/en`); slug giữ tiếng Việt ở mọi ngôn ngữ.
- CMS chỉ tiếng Việt, giao diện sáng, noindex.
- Mọi thao tác ghi trong CMS đều ghi Nhật ký; mọi thao tác xoá/khoá đều hỏi xác nhận.
- Bộ lọc danh sách CMS nằm trên URL (chia sẻ link, F5, Back giữ nguyên).
- API trả `{ data, meta? }` khi thành công, `{ error: { code, message, details } }` khi lỗi; ngôn ngữ qua header `x-locale`.
