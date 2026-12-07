# Trang chủ

- **Đường dẫn:** `/` (`/ko`, `/en`)
- **Quyền:** Công khai
- **Mục đích:** Giới thiệu nko, dẫn khách tới Gói dịch vụ, Tìm trường, Cẩm nang và hộp thoại Nhận tư vấn.

## Thành phần
- Hero: tiêu đề, nút "Nhận tư vấn" (mở hộp thoại form tư vấn, nguồn `HOME_HERO`), nút "Tìm trường", 4 con số (giá trị lấy từ Cấu hình website).
- Khối chọn gói (v1.2): 2 nút lộ trình *Du học từ Việt Nam* / *Lên chuyên ngành tại Hàn*, bấm nút nào hiện gói của lộ trình đó; thẻ gói luôn căn giữa.
- (07/12/2026) Không còn khối form "Tư vấn miễn phí · Nhận lộ trình riêng cho bạn" trên trang — form mở bằng hộp thoại từ Hero, header, CTA cuối trang.
- Trường nổi bật: ô tìm nhanh trường + tối đa 6 trường theo thứ tự CMS đặt + nút "Tìm kiếm nâng cao".
- Quy trình 5 bước.
- Hành trình du học 6 chặng (Cẩm nang, v1.0): bấm ga đổi bài tại chỗ; ẩn cả khối khi Cẩm nang dưới 3 bài.
- Dải số liệu (4 con số từ Cấu hình website), CTA cuối trang.

## Quy tắc
- Dữ liệu trường/gói/bài/cấu hình lấy phía server, CMS sửa là làm mới ngay (revalidate tag).
- Không hiện giá gói ở v1. Nội dung "Về NKO" nằm ở trang Về chúng tôi (không lặp ở trang chủ); Quy trình 5 bước và dải số liệu chỉ ở trang chủ.
- Ghi sự kiện PAGE_VIEW cho Dashboard (bỏ qua bot và /admin).

## API (backend `/api/v1`)
- `GET /public/schools/featured`
- `GET /public/service-packages?track=STUDY_FROM_VN|MAJOR_IN_KR`
- `GET /public/posts/journey`
- `GET /public/site-settings`
- `POST /public/leads`
- `POST /public/analytics/events`

## Mã nguồn
- `frontend/src/app/[locale]/(site)/page.tsx`
- `frontend/src/features/home/`
- `frontend/src/features/service-packages/ui/package-chooser.tsx`
- `frontend/src/features/posts/ui/home-journey.tsx`
- `frontend/src/features/leads/`
