# Trang chủ

- **Đường dẫn:** `/` (`/ko`, `/en`)
- **Quyền:** Công khai
- **Mục đích:** Giới thiệu nko, dẫn khách tới Tìm trường, Gói dịch vụ và form Nhận tư vấn.

## Thành phần
- Hero: tiêu đề, ô tìm nhanh trường, nút Nhận tư vấn (mở dialog form).
- Giới thiệu nko.
- Khối form tư vấn (nguồn `HOME_HERO`).
- Trường nổi bật: tối đa 6 trường theo thứ tự CMS đặt.
- Các bước du học.
- Gói dịch vụ tuyến "Du học từ VN".
- Dải số liệu, CTA cuối trang.

## Quy tắc
- Dữ liệu trường/gói lấy phía server, cache 1 giờ, CMS sửa là làm mới ngay (revalidate tag).
- Không hiện giá gói ở v1.
- Ghi sự kiện PAGE_VIEW cho Dashboard (bỏ qua bot và /admin).

## API (backend `/api/v1`)
- `GET /public/schools/featured`
- `GET /public/service-packages?track=STUDY_FROM_VN`
- `POST /public/leads`
- `POST /public/analytics/events`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/page.tsx`
- `frontend/src/features/home/`
- `frontend/src/features/schools/ui/school-quick-search.tsx`
- `frontend/src/features/leads/`
