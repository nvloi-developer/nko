---
name: nko-cms-admin
description: Quy tắc xây dựng CMS/Admin tự build của NKO tại route /admin trong cùng app Next.js (frontend/) — layout, menu theo quyền, khung CRUD dùng chung, form trường/chương trình/học bổng/bản dịch, gói dịch vụ, lead, học viên, xuất Excel, audit log, dashboard thống kê, quản trị viên và ma trận phân quyền. Dùng khi làm bất kỳ màn hình hay chức năng quản trị nào của NKO, hoặc khi nhắc tới CMS, admin, dashboard, phân quyền, audit log.
---

# NKO CMS / Admin — `frontend/src/app/admin` (BẢN NHÁP v0.3)

✅ CMS **tự build**, chạy **chung app Next.js** với website, route `/admin`. Phạm vi module: MASTER_PROMPT §3. Đọc kèm: `nko-clean-architecture`, `nko-auth` (phân quyền), `nko-ui-design-system`, `nko-backend-api`.

## 1. Kiến trúc trong app chung
```
frontend/src/
├─ app/admin/
│  ├─ login/page.tsx
│  └─ (panel)/                 # layout có sidebar + topbar, kiểm đăng nhập + quyền
│     ├─ layout.tsx
│     ├─ page.tsx              # dashboard
│     ├─ schools/ … majors/ … regions/ … service-packages/ …
│     ├─ leads/ … students/ … audit-logs/ …
│     └─ admins/ (+ [id]/permissions)
└─ features/admin/<resource>/  # domain / application / infrastructure / ui (giống feature website)
```
- **Tách bundle**: code CMS chỉ nằm dưới `app/admin` và `features/admin` → không bao giờ tải ở trang public. Không import gì từ `features/admin` vào trang website (ESLint boundaries chặn).
- Trang sau đăng nhập chủ yếu client-side (TanStack Query) gọi `/api/v1/admin/*`. `robots: noindex` cho toàn `/admin`. Không ghi analytics cho `/admin`.
- `/admin` không nằm dưới `[locale]`; chữ lấy từ namespace `admin` trong message ✅ (v1 chỉ tiếng Việt, chỉ giao diện sáng).

## 2. Menu & quyền
- `ADMIN_NAV` (constants) là nguồn duy nhất: `{ key, href, icon, labelKey, requiredPermission | superAdminOnly }`.
- Sidebar = `ADMIN_NAV` lọc theo `usePermissions()`; layout server kiểm lại và chặn URL truy cập trực tiếp (chi tiết `nko-auth` §4).
- Admin chưa có quyền nào → trang "Bạn chưa được cấp quyền. Liên hệ quản trị viên."

## 3. Khung CRUD dùng chung (viết một lần)
`src/features/admin/shared/ui/`:
- `AdminShell` (sidebar navy, topbar tên + vai trò + đăng xuất), `PageHeader` (tiêu đề, breadcrumb, actions).
- `DataTable` (TanStack Table: cột, sắp xếp server, phân trang, chọn số dòng, empty/loading/error), `FilterBar` (lọc lưu trên URL).
- `ResourceListPage` / `ResourceFormPage` — nhận cấu hình (cột, field, repository, permission) → mỗi màn chỉ khai báo.
- `TranslationTabs` (VI bắt buộc | KO | EN, chấm báo thiếu), `SortableList` (kéo thả quyền lợi gói, chương trình, ảnh), `ImageUpload`, `StatusBadge`, `ConfirmDialog`, `PermissionGate`, `ExportButton`.
- Form: react-hook-form + zod (schema form ở `features/admin/<resource>/domain`); lỗi validate từ backend (`details`) map vào field.

## 4. Quy tắc CRUD
- Slug tự sinh từ tên `vi` (bỏ dấu), sửa tay được; backend kiểm trùng (409).
- Xoá luôn có `ConfirmDialog`. Trường/gói/danh mục: soft delete; trường còn hiển thị thì gợi ý chuyển "Lưu trữ" thay vì xoá.
- Lưu xong: toast "Đã lưu", invalidate query liên quan (website tự cập nhật qua revalidate do backend gửi).
- Danh sách: lọc/sắp xếp/phân trang phía server, trạng thái trên URL.

## 5. Từng module
- **Dashboard** (`dashboard:read`): chọn khoảng Hôm nay / 7 ngày / 30 ngày → thẻ số: lượt truy cập, khách truy cập, lượt xem trang, lượt tìm trường, lượt xem chi tiết trường, lead mới, học viên mới. Biểu đồ đường 30 ngày (lượt truy cập + lượt tìm trường, `recharts` chỉ trong `/admin`) + bảng Top 5 trường được tìm kiếm nhiều nhất (đếm lượt bấm mở trường từ kết quả tìm kiếm). Ghi chú nhỏ "Không tính truy cập CMS".
- **Trường**: form chia tab — *Thông tin chung* (slug, tên Hàn, khu vực, thành phố, địa chỉ, maps, website, loại trường, năm thành lập, **Top tier** (Top 1/2/3/không xếp hạng), số SV, SV quốc tế, KTX + phí, phí hồ sơ, logo, cover, trạng thái) · *Nội dung* (`TranslationTabs`: tên, mô tả ngắn, tổng quan, thế mạnh, điều kiện tuyển sinh, KTX, SEO) · *Chương trình* (bảng con: bậc, ngành, học phí + kỳ, TOPIK, thời gian, kỳ nhập học, ngôn ngữ, bản dịch tên/ghi chú) · *Học bổng* · *Ảnh* (thư viện, kéo thả). Nút "Xem trên website". Danh sách có lọc khu vực/Top tier/trạng thái/nổi bật và thao tác bật/tắt nổi bật + thứ tự nổi bật.
- **Ngành / Khu vực**: bảng + dialog form với `TranslationTabs`.
- **Gói dịch vụ**: tab theo tuyến; tên/phụ đề/nhãn (dịch), nổi bật, hiển thị, quyền lợi kéo thả (dịch từng dòng). Không có giá.
- **Lead**: lọc trạng thái/tuyến/nguồn/khoảng ngày; danh sách có cột "Quan tâm (mới nhất)" + badge "N yêu cầu" khi lead được gộp; chi tiết đủ thông tin form + **Lịch sử quan tâm** (gói/trường, nguồn, ngôn ngữ, thời gian — mới nhất trước) theo mockup; đổi trạng thái theo luồng hợp lệ (nút chỉ hiện bước hợp lệ); ghi chú nội bộ; `ExportButton` (`lead:export`) xuất xlsx theo bộ lọc.
- **Học viên**: danh sách (tên, email, SĐT, loại hồ sơ, ngày đăng ký, trạng thái); chi tiết; khoá/mở (`student:update`); xuất xlsx (`student:export`). Không sửa thông tin cá nhân của học viên.
- **Nhật ký thao tác** (`audit_log:read`): bảng thời gian, người, hành động, màn, bản ghi, tóm tắt; xem chi tiết before/after dạng diff; lọc theo người/màn/hành động/ngày.
- **Quản trị viên** (super_admin): danh sách admin; tạo (email, họ tên, mật khẩu tạm, chọn quyền ban đầu); khoá/mở; đặt lại mật khẩu tạm.
- **Phân quyền** (super_admin): ma trận hàng = màn hình (resource), cột = `Xem / Thêm / Sửa / Xoá / Xuất` (ô không hợp lệ bị ẩn); tick hàng/cột nhanh; tick hành động ghi tự kéo `Xem`; nút Lưu → `PUT /admin/admins/{id}/permissions`; hiển thị ai sửa lần cuối.

## 6. Upload ảnh
Xin signed URL từ backend → upload thẳng Supabase Storage `public-media` → lưu URL. Nhận jpg/png/webp ≤ 2MB; nén/resize phía client (≤ 1920px) trước khi upload.

## 7. Không làm ở v1
Testimonial, page builder, sửa nội dung section trang chủ, module Cấu hình website, email ngoài email trạng thái hồ sơ, xuất CSV — trừ khi MASTER_PROMPT cập nhật. (Bài viết Cẩm nang v1.0, Lead/Hồ sơ du học/Cấu hình hồ sơ v1.1 đã vào v1 — MASTER_PROMPT §3.1.)
