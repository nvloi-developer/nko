---
name: nko-frontend
description: Quy tắc xây dựng website NKO (nko.vn) bằng Next.js App Router trong folder frontend/ theo Clean Architecture — routing theo locale, sitemap v1, gọi NestJS API qua repository, trang chủ, màn Tìm trường với bộ lọc nâng cao, trang chi tiết trường, trang gói dịch vụ, form lead, đăng ký/đăng nhập, analytics, SEO và ngân sách hiệu năng. Dùng khi tạo hoặc sửa trang, layout, component, hook, data fetching, form hay state của website NKO.
---

# NKO Frontend — website trong `frontend/` (BẢN NHÁP v0.3)

Đọc kèm (bắt buộc): `nko-clean-architecture`, `nko-scope-guard`, `nko-ui-design-system`, `nko-i18n`, `nko-code-conventions`, `nko-auth` (đăng nhập). CMS `/admin` cùng app: `nko-cms-admin`.

## 1. Sitemap v1 (chỉ những route này; mỗi route có bản `/ko/...`, `/en/...`)
| Route | Trang | MASTER_PROMPT |
|---|---|---|
| `/` | Trang chủ | §2.2 |
| `/goi-dich-vu/du-hoc-tu-vn` | Gói — Du học từ VN | §2.3 |
| `/goi-dich-vu/len-chuyen-nganh` | Gói — Lên chuyên ngành tại HQ | §2.4 |
| `/truong-nganh` | Tìm trường | §2.5 |
| `/truong-nganh/[slug]` | Chi tiết trường | §2.7 |
| `/so-sanh-truong?schools=a,b,c` | So sánh trường | §2.6 |
| `/truong-yeu-thich` | Trường yêu thích | §2.6 |
| `/dang-nhap`, `/dang-ky`, `/dang-ky/chon-loai-ho-so` | Auth | §2.8 |
| `/tai-khoan` | Tài khoản học viên | §2.8 |
| `/chinh-sach-bao-mat` | Chính sách bảo mật | §7 |
| `/auth/callback` | OAuth callback (kỹ thuật) | — |
| `/api/revalidate` | Route handler nhận tag revalidate từ backend (kỹ thuật) | — |

## 2. Cấu trúc thư mục
```
frontend/src/
├─ app/
│  ├─ [locale]/
│  │  ├─ (site)/        # layout: Topbar, SiteHeader (LanguageSwitcher + ThemeToggle + ⭐), SiteFooter, FloatingContacts, MobileTabBar (Trang chủ · Trường · Gói dịch vụ · Tài khoản), CompareTray
│  │  │  ├─ page.tsx
│  │  │  ├─ goi-dich-vu/[track-slug]/page.tsx   # một page cho 2 tuyến (map slug → Track)
│  │  │  ├─ truong-nganh/page.tsx · truong-nganh/[slug]/page.tsx
│  │  │  ├─ tai-khoan/page.tsx · chinh-sach-bao-mat/page.tsx
│  │  └─ (auth)/dang-nhap · dang-ky · dang-ky/chon-loai-ho-so
│  ├─ admin/            # CMS (nko-cms-admin)
│  ├─ auth/callback/route.ts
│  └─ api/revalidate/route.ts
├─ features/            # theo nghiệp vụ, mỗi feature 4 tầng: domain / application / infrastructure / ui
│  ├─ schools/  school-compare/  favorites/  service-packages/  leads/  account/  auth/  analytics/  home/  theme/
│  └─ admin/…           # chỉ CMS dùng
├─ shared/
│  ├─ ui/               # design system (nko-ui-design-system)
│  ├─ api/              # api-client (fetch có kiểu), schema.d.ts (sinh từ OpenAPI), error mapping
│  ├─ config/           # env (zod), i18n
│  ├─ constants/        # routes, api-routes, site, enums, permissions, cache-tags, limits
│  └─ lib/              # tiện ích thuần (format, slug, url)
├─ i18n/                # cấu hình next-intl (routing, request)
├─ middleware.ts        # locale (bỏ qua /admin, /api, /auth)
└─ messages/{vi,ko,en}.json
```
- Ví dụ một feature hoàn chỉnh: `nko-clean-architecture/references/frontend-example.md`.
- Hai tuyến gói dịch vụ dùng **một** page + một bộ component, khác dữ liệu (DRY). Map slug ↔ Track ở `ROUTES`.

## 3. Data fetching
- Website **không** truy cập Supabase DB. Mọi dữ liệu qua backend `/api/v1/public/*` bằng `shared/api/api-client.ts` (fetch có kiểu từ OpenAPI, gắn `locale`, map lỗi `error.code` → message i18n).
- Supabase JS chỉ cho Auth, bọc trong `features/auth/infrastructure`.
- Trang public là **Server Component**; fetch dùng `next: { tags: [CACHE_TAGS.schools], revalidate: 3600 }` → backend gọi `/api/revalidate` khi CMS sửa → dữ liệu mới ngay, trang vẫn phục vụ từ cache (nhanh).
- Trên production, server Next gọi backend qua `http://127.0.0.1:4000` (cùng VPS — `API_INTERNAL_URL`); trình duyệt gọi `/api/v1/...` cùng domain.
- Env đọc qua `shared/config/env.ts` (zod); chỉ `NEXT_PUBLIC_*` dùng ở client.

## 4. Trang chủ
- Section theo MASTER_PROMPT §2.2; section tĩnh lấy chữ từ message `home.*`, số liệu hero/dải số và liên hệ từ `siteSettingsServerRepository` (CMS Cấu hình website, `features/site-settings`).
- Section Tìm trường: `SchoolQuickSearch` (ô từ khoá → điều hướng `/truong-nganh?keyword=`) + `SchoolCard` × 6 từ featured API + nút "Tìm trường nâng cao".
- Section Gói dịch vụ: `PricingGrid` dữ liệu tuyến `STUDY_FROM_VN`.

## 5. Tìm trường `/truong-nganh` (giao diện mới)
- `features/schools/domain/school-filters.ts`: type `SchoolFilters` + `parseFiltersFromSearchParams` / `toSearchParams` / `countActiveFilters` / `isDefaultState` — logic thuần, có unit test.
- URL: `?keyword=&regionIds=..&programTypes=..&topTiers=..&levels=..&majorIds=..&tuitionRanges=..&topikLevels=..&sort=&page=`. Đổi lọc → `router.replace` (không rác history), reset `page`. Debounce từ khoá 300ms.
- `isDefaultState` → render "Trường nổi bật" (featured, render server sẵn). Ngược lại → kết quả tìm kiếm (server render lần đầu theo searchParams; tương tác sau dùng `useSearchSchools` + `keepPreviousData` để không nháy).
- Sắp xếp: `SchoolSortSelect` với các giá trị `SchoolSort` (mặc định `RELEVANCE` — thứ tự định nghĩa ở MASTER_PROMPT §2.5, backend thực hiện).
- Học phí luôn hiển thị qua `TuitionAmount` (₩ + tooltip/nhấn giữ hiện VND theo `KRW_TO_VND_RATE`, ghi "tỉ giá tham khảo").
- Bố cục: `SchoolSearchBar` · `SchoolFilterPanel` (desktop sidebar sticky; mobile `Sheet` + nút "Xem N kết quả") · `ActiveFilterChips` · `SchoolSortSelect` · `SchoolResultGrid` · `Pagination`. Mỗi nhóm lọc là `FilterGroup` dùng chung (checkbox list, có ô tìm cho Ngành, có đếm số đã chọn).
- Option: khu vực & ngành từ `/public/school-filters`; enum (loại hình, Top tier, bậc, TOPIK đúng mức, khoảng học phí, `SchoolSort`) từ constants + nhãn từ `enums.*`. "Sau ĐH" = `MASTER`+`DOCTOR` gói trong một option ở domain.
- Skeleton / empty ("Không tìm thấy trường phù hợp — thử bỏ bớt bộ lọc" + nút xoá lọc) / error (nút thử lại).
- Ghi `SCHOOL_SEARCH` (bộ lọc + số kết quả) khi kết quả tải xong, debounce để không ghi mỗi phím gõ; ghi `SCHOOL_SEARCH_CLICK` khi bấm mở trường từ kết quả.

## 5b. Yêu thích & So sánh
- `features/favorites`: port `FavoriteStore` với hai cài đặt — `LocalFavoriteStore` (localStorage, khách) và `ApiFavoriteStore` (`/public/me/favorite-schools`, đã đăng nhập). Hook `useFavorites()` chọn cài đặt theo trạng thái đăng nhập (Dependency Inversion) — `FavoriteButton` không biết dữ liệu nằm đâu. Sau đăng nhập gọi `merge` một lần rồi xoá localStorage. Cập nhật lạc quan (optimistic), lỗi thì hoàn tác + toast.
- `features/school-compare`: store nhẹ (React context + localStorage, không thêm thư viện state) giữ tối đa `MAX_COMPARE_SCHOOLS` slug. Trải nghiệm làm **đúng như mockup v1.3.0** (màn "So sánh — …" và "Tìm trường — khay"):
  - `CompareToggle`: nút pill "+ So sánh" / "✓ Đã chọn so sánh" (không dùng checkbox nhỏ), có `aria-pressed`, hiệu ứng pop khi chọn. Dùng ở thẻ trường, hero chi tiết, thanh CTA mobile.
  - `CompareCoach`: dải gợi ý 1 lần ở Tìm trường cho người mới ("bấm + So sánh trên 2–3 trường…"), bấm "Đã hiểu" thì nhớ trong localStorage.
  - `CompareTray` (layout `(site)`, hiện ở Trang chủ / Tìm trường / Yêu thích / Chi tiết khi có ≥ 1 trường): trượt lên khi xuất hiện lần đầu; 3 ô (ô trống = nút "+ Thêm trường" mở `SchoolPicker`); dòng hướng dẫn theo số trường (1 → "chọn thêm ít nhất 1", 2 → "sẵn sàng, thêm được 1 nữa", 3 → "đã đủ"); nút "So sánh ngay" bật và nhấp nháy nhẹ 2 lần khi đủ 2 trường; thu gọn thành pill "So sánh 2/3". Chọn trường thứ 4 → khay rung + toast hướng dẫn, không mở dialog chặn.
  - `SchoolPicker` (Dialog): tìm theo tên, nhóm "Trường yêu thích" lên đầu, thêm/bỏ ngay trong dialog — người dùng không phải rời trang đang xem.
  - Trang `/so-sanh-truong` đọc `schools` từ URL → server fetch `/public/schools/compare` → `CompareTable`: hàng khai báo bằng config `COMPARE_ROWS` (nhóm: Tổng quan / Học phí & đầu vào / Đời sống; mỗi hàng có `best: 'min'|'max'` tuỳ chọn → nhãn "Thấp nhất/Nhiều nhất" cho học phí, TOPIK, số học bổng). Hàng tiêu đề trường dính khi cuộn; ô khác nhau tô nhẹ; "Chỉ hiện điểm khác nhau"; cột "+ Thêm trường" khi < 3; "Chia sẻ link", "Xoá tất cả"; cuối bảng mỗi trường có "Tư vấn trường này" + ⭐. **Mobile không cuộn ngang**: nhãn hàng nằm trên, giá trị chia đều N cột. Chưa đủ 2 trường → màn hướng dẫn 3 bước + "Chọn trường ngay" + chip thêm nhanh.
- Ổ trạng thái trên trình duyệt đọc sau hydrate để không lệch SSR.

## 5c. Theme Sáng/Tối
- `next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`), `ThemeToggle` cạnh `LanguageSwitcher`. Script chặn nháy màu do `next-themes` chèn sẵn; `suppressHydrationWarning` trên `<html>`.
- Màu chỉ qua token ngữ nghĩa (xem `nko-ui-design-system` §1); kiểm Lighthouse/AA ở cả hai chế độ. `/admin` cố định light ở v1.

## 6. Chi tiết trường `/truong-nganh/[slug]`
- Server Component + `generateStaticParams` cho trường nổi bật, còn lại render theo yêu cầu rồi cache (ISR, tag `school:{slug}`). Không có trường → `notFound()`.
- **Nút Quay lại** (`BackButton`): ở góc trên hero và ở đầu thanh tab (luôn với tới được khi đã cuộn). Nhãn theo nơi đến ("Quay lại Tìm trường / Yêu thích / So sánh / Trang chủ / <tên trường>"). Có lịch sử trong app → `router.back()` (Tìm trường giữ nguyên bộ lọc vì nằm trên URL, Next tự khôi phục vị trí cuộn); vào thẳng từ link ngoài → về `/truong-nganh`.
- **Nội dung đặt trong một khung tab dùng chung** (`SchoolDetailTabs`, dựng trên primitive `Tabs` của Radix) — **không** làm landing page cuộn tới anchor. 8 tab theo thứ tự: Tổng quan · Chương trình đào tạo · Điều kiện tuyển sinh · Học bổng · Ký túc xá & sinh hoạt · Thư viện ảnh · Vị trí · Trường tương tự (tab không có dữ liệu thì ẩn; tab có số lượng hiện badge số).
  - Bấm tab: chỉ thay nội dung panel (fade + trượt 8px, 220ms); thanh tab sticky đứng yên tại chỗ; nếu người dùng đã cuộn quá đầu khung thì đưa đầu panel về ngay dưới thanh tab (không nhảy trang). Gạch chân vàng trượt sang tab mới; tab đang chọn tự cuộn vào giữa thanh tab trên mobile. Panel có `min-height` để không giật bố cục.
  - Tab đang mở lưu ở URL `?tab=programs` (`router.replace`, chia sẻ được, F5 giữ nguyên). Bàn phím: ←/→/Home/End theo chuẩn WAI-ARIA tabs.
  - Toàn bộ dữ liệu các tab đã có trong response chi tiết → đổi tab không gọi API. Thư viện ảnh/lightbox tải lười khi mở tab.
  - Component con trong `features/schools/ui/school-detail/`: `SchoolHero`, `SchoolQuickFacts`, `SchoolDetailTabs` + các panel `SchoolOverview`, `SchoolPrograms` (segmented theo bậc), `SchoolAdmission`, `SchoolScholarships`, `SchoolDormitory`, `SchoolGallery`, `SchoolLocation`, `SimilarSchools` (dùng `SchoolCard`).
- Desktop: cột phải `LeadForm` gắn `schoolId` (sticky). Mobile: ẩn cột phải, thay bằng thanh CTA dính đáy (⭐ · + So sánh · "Tư vấn trường này" mở dialog form).
- `generateMetadata` + JSON-LD `CollegeOrUniversity`. Ghi `SCHOOL_VIEW`.

## 7. Form (lead, đăng ký, tài khoản)
- `LeadForm` **một component** cho 4 nơi (props `source`, `defaultTrack`, `defaultPackageId`, `schoolIds[]` — trang chủ, gói dịch vụ, chi tiết trường, trang So sánh "Tư vấn cả N trường"); bên trong gọi `useSubmitLead` (application) → `LeadRepository` (infrastructure).
- react-hook-form + zod (schema ở `features/leads/domain`). SĐT: `0xxxxxxxxx`, `+84…`, `+82…`. Visa **tự điền** theo bậc học bằng hàm domain `deriveVisaType`, người dùng vẫn đổi được; khi đã tự đổi (`visaTouched`) thì đổi bậc học không ghi đè.
- Checkbox đồng ý chính sách bắt buộc **mỗi lần gửi**. ⛔ Turnstile → v2.
- **Nhớ liên hệ** (v0.6): chỉ sau khi gửi thành công có đồng ý, lưu `{name, phone}` vào localStorage qua `ContactStorage` (port ở application, adapter ở infrastructure); đã đăng nhập thì lấy từ profile. Lần sau form hiện thẻ gọn "Gửi với: Tên · SĐT" + "Sửa" + "Không phải bạn?" (xoá) — chỉ còn chọn tuyến/bậc nếu cần và bấm gửi. Theo mockup màn `lead-saved`.
- Response `merged: true` → thông báo "Đã bổ sung vào yêu cầu trước, tư vấn viên sẽ thấy tất cả".
- Sau gửi: disable nút, trạng thái thành công trong card/dialog (không `alert()`), lỗi dưới field + toast lỗi chung.

## 8. Analytics (cho dashboard CMS)
- `features/analytics`: hook `useTrackPageView` gắn ở layout `(site)` (không có ở `/admin`), hàm `trackEvent(type, payload)` dùng `navigator.sendBeacon` → `POST /api/v1/public/analytics/events`.
- Cookie first-party `nko_vid` (1 năm) và `nko_sid` (30 phút trượt), đặt trong middleware; không thu thập dữ liệu cá nhân.

## 9. Hiệu năng (ngân sách bắt buộc)
- Lighthouse mobile ≥ 90 (Trang chủ, Tìm trường, Chi tiết trường); LCP < 2.5s 4G; CLS < 0.1; JS client trang chủ < 150KB gzip.
- Server Component mặc định; `'use client'` chỉ cho phần tương tác nhỏ nhất (form, filter, dropdown, language switcher). Không đưa cả section thành client.
- `next/image` (kích thước cố định, `priority` cho ảnh hero/LCP, `sizes` đúng), ảnh trường từ Supabase Storage qua loader/remotePatterns, định dạng webp/avif.
- `next/font/google` (self-host, `display: swap`): `Noto Serif Display` + `Noto Sans` subset `vietnamese`, `latin`; `Noto Serif KR` + `Noto Sans KR` chỉ nạp khi locale `ko` (preload false) để giữ ngân sách JS/CSS trang VI/EN. Nguồn: mockup v1.3.0.
- Không thư viện nặng ở website (không moment, lodash full, chart lib). Thư viện CMS (TanStack Table, chart) chỉ import trong `/admin`.
- `dynamic()` cho thành phần dưới màn hình đầu (gallery lightbox, dialog form gói).
- `output: 'standalone'` để chạy pm2 gọn nhẹ; bật nén (`compress` của Next ở v1; Nginx/Cloudflare ở v2); static asset cache dài hạn.
- Kiểm `next build` output size mỗi PR thay đổi trang public.

## 10. SEO
- `generateMetadata` mọi trang (title `<Trang> | NKO – Du học Hàn Quốc`, theo locale), OG, canonical, `hreflang` (vi/ko/en/x-default).
- `sitemap.ts` (gồm trang chi tiết trường, 3 ngôn ngữ), `robots.ts` (chặn `/admin`, `/api`, `/tai-khoan`, `/truong-yeu-thich`, `/so-sanh-truong`). Môi trường chưa chính thức → `noindex`.

## 11. Không làm ở v1
Chi phí/tính phí, testimonial, trợ lý AI (kể cả nút), quiz, giá gói, thanh toán, quên mật khẩu, đăng nhập Facebook/Zalo/Kakao — trừ khi MASTER_PROMPT cập nhật. (Cẩm nang v1.0 và Hồ sơ du học / upload giấy tờ v1.1 đã vào v1.)
