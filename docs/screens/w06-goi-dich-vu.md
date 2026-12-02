# Gói dịch vụ

- **Đường dẫn:** `/goi-dich-vu/du-hoc-tu-vn`, `/goi-dich-vu/len-chuyen-nganh`
- **Quyền:** Công khai
- **Mục đích:** Các gói tư vấn theo 2 tuyến; chọn gói mở form tư vấn.

## Thành phần
- Chuyển tuyến; thẻ gói (gói nổi bật viền vàng, nhãn "Phổ biến nhất"); danh sách quyền lợi.

## Quy tắc
- Không có giá ở v1.
- Bấm gói → form tư vấn điền sẵn gói (nguồn `SERVICE_PACKAGE`).

## API (backend `/api/v1`)
- `GET /public/service-packages?track=…`
- `POST /public/leads`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/goi-dich-vu/[trackSlug]/page.tsx`
- `frontend/src/features/service-packages/`
