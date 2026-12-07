---
name: nko-ui-design-system
description: Design system và thư viện component dùng chung của NKO cho cả website và CMS /admin (frontend/src/shared/ui) — tokens màu mockup v1.3.0 "Đêm Seoul" (than/giấy/đồng, Noto Serif Display + Noto Sans), typography, spacing, primitives (Button, Input, Dialog, Sheet…), component nghiệp vụ tái sử dụng (SchoolCard, PricingCard, LeadForm, FilterGroup…), quy tắc composition và accessibility. Dùng khi dựng hoặc sửa bất kỳ giao diện nào của NKO, tạo component mới, chọn màu/khoảng cách, vẽ mockup v1, hoặc chuyển mockup HTML sang React.
---

# NKO UI Design System (v0.9 — mockup v1.3.0 "Đêm Seoul")

Một design system cho **cả website và CMS** — viết một lần, dùng mọi nơi. Nguồn giao diện: `docs/mockup-v1.3.0.html` (desktop) + `docs/mockup-v1.3.0-mobile.html` (mobile), khách chọn 02/12/2026 (có thể đổi ở v2). Giá trị gốc nằm trong mã nguồn mockup `_mockup-src/v1.x/v13.css` (+ `shared.css`, `photos.js`).

## 1. Design tokens (nguồn: `:root` / `.dark` trong v13.css)
Khai báo một lần ở `src/shared/ui/tokens.css` (CSS variables) + `tailwind.config` (map sang biến). Không viết mã hex trong component.

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `char` / `char-2` | `#14130F` / `#1E1C17` | — | header, footer, lớp phủ hero, nút tối |
| `bg` | `#F3EEE3` (giấy) | `#14130F` | nền trang |
| `surface` / `surface-2` / `surface-3` | `#FAF7F0` / `#ECE5D6` / `#E3DAC7` | `#1E1C17` / `#191814` / `#2A2721` | thẻ, section mềm |
| `brand` / `brand-hover` | `#B08D57` / `#C29F68` (đồng) | giữ nguyên | nút chính, topbar, gạch chân link, focus |
| `on-brand` | `#14130F` | `#14130F` | chữ trên nền đồng (chữ than) |
| `brand-ink` | `#7F602E` | `#CFB07A` | chữ/nhãn màu đồng trên nền sáng |
| `brand-soft` / `brand-tint` | `#EFE5D0` / `#E0CDA8` | `#2B2419` / `#4A3C26` | badge, nền đang chọn |
| `heading` / `ink` / `muted` | `#1C1A15` / `#2A2620` / `#6B6457` | `#F3EEE3` / `#E6DFD0` / `#A79E8C` | tiêu đề / chữ thân / chữ phụ |
| `line` | `#D9CFBC` | `#36322B` | đường kẻ mảnh 1px |
| `ok` / `ok-soft` / `ok-ink` | `#5E7A2E` / `#E7EAD3` / `#4C6324` | — / `#232A17` / `#B8C98A` | trạng thái tốt |
| `warn` | `#9A6A1E` | | cảnh báo |
| `danger` / `danger-soft` | `#A53A1E` / `#F4E0D6` | — / `#3A1E15` | lỗi, nút xoá |

- **Phong cách**: than · giấy · đồng; bo góc mềm (Ngọc chốt 05/12/2026: khung 12px, nút/ô nhập/chip 8px, badge 6px — `radius.css`, token `--r`, `--r-s`, `--r-xs`); đường kẻ 1px; không bóng đổ trừ dialog/dropdown (`0 30px 60px -30px rgba(20,19,15,.5)`; tối `rgba(0,0,0,.8)`).
- **Bố cục đặc trưng**: topbar nền đồng (thông báo căn giữa, chữ than); header nền than, logo bản tối ở giữa, menu trái, công cụ phải (cao 84px); hero toàn màn hình ảnh đêm Seoul + lớp phủ gradient than; thẻ trường kiểu "thực đơn" (tên giữa, học phí serif bên trái, nút bên phải); CTA cuối trang ảnh nền + phủ tối; footer nền than.
- **Logo**: `frontend/public/brand/logo-nko.svg` + `logo-nko-dark.svg` (từ `docs/brand/`). Header luôn nền than → dùng bản tối. Component `BrandLogo`, cao 34px.
- **Font** (`next/font/google`, tự host khi build): tiêu đề `Noto Serif Display` 500, **viết hoa đầu câu** (không IN HOA toàn bộ); thân `Noto Sans` 16px/1.7; tiếng Hàn `Noto Serif KR` (tiêu đề, chữ Hàn trang trí) + `Noto Sans KR` (thân). Nút, menu, tab, nhãn nhỏ, tiêu đề cột footer: Noto Sans 13px/600, IN HOA, giãn chữ 1.2px. Số liệu (học phí, KPI, chỉ số hero, số bước): serif.
- **Cỡ chữ**: hero H1 62/1.08 (≤920px: 36/1.12) · H2 44/1.1 (30) · tiêu đề trang 48/1.1 (30) · CTA band 50/1.08 (32) · tên thẻ trường 23/1.15 · nhãn `lbl` 12/600/IN HOA/giãn 3px/`brand-ink`.
- Container 1280px, padding ngang 22px (mobile 16px); section padding dọc 104px (mobile 56px). Breakpoints: `sm` 560px, `md` 920px, `lg` 1280px.
- **Ảnh**: ảnh minh hoạ Unsplash (giấy phép miễn phí) như mockup: hero/CTA/đăng nhập tải về `frontend/public/images/`; ảnh trường mẫu là URL trong dữ liệu seed (admin thay bằng ảnh thật qua CMS). Ảnh cảnh đêm có filter `brightness(.6) saturate(.75) sepia(.12)`; ảnh thẻ `saturate(.8) sepia(.1)` + phủ gradient đáy.
- **Dark mode** ✅ (website): mỗi token có giá trị `.dark` trong `tokens.css`; component chỉ dùng token ngữ nghĩa. Header/footer vốn tối nên giữ nguyên. CMS chỉ chế độ sáng.
- Motion (token trong `tokens.css`):
  | Token | Giá trị | Dùng cho |
  |---|---|---|
  | `--ease-out` | `cubic-bezier(.2,.8,.2,1)` | mọi chuyển động vào |
  | `--dur-fast` 180ms | hover, đổi màu, chip | |
  | `--dur-base` 220–280ms | đổi tab (panel fade + trượt 8px), gạch chân tab trượt, dialog pop-in | |
  | `--dur-slow` 350ms | khay so sánh trượt lên, toast | |
  - Phản hồi thao tác: chọn so sánh/yêu thích → pop (scale 1.08, 300ms); vượt giới hạn → rung nhẹ 450ms + toast; nút chính vừa sẵn sàng → nhấp nháy viền 2 lần.
  - Thẻ **không** nhấc khi hover; ảnh trong thẻ zoom 1.04 trong 500ms. Không animation > 500ms, không lặp vô hạn. `prefers-reduced-motion: reduce` → tắt hết.
- Icon: `lucide-react`, cỡ 16/20/24, nét mảnh (stroke 1.5).

## 2. Tầng component (`src/shared/ui`)
Thứ tự phụ thuộc một chiều: **primitives → composites → business**. Business component không được dùng trong primitives.

**Primitives** (không biết nghiệp vụ, không chữ cứng — chữ qua props)
`Button` (variant `primary|navy|outline|ghost|danger`, size `sm|md|lg`, `loading`, `asChild`) · `IconButton` · `Input` · `Textarea` · `Select` · `Checkbox` · `Radio` · `Switch` · `FormField` (label + hint + error, gắn `aria-describedby`) · `Badge` · `Chip` (toggle) · `Card` · `Skeleton` · `Spinner` · `Tooltip` · `Dialog` · `Sheet` (bottom/side) · `DropdownMenu` · `Tabs` · `Accordion` · `Toast` · `Pagination` · `EmptyState` · `ErrorState` · `Container` · `Section` (`tone`, `eyebrow`, `title`, `lead`).
Dialog/Dropdown/Sheet/Tabs/Accordion/Tooltip bọc Radix UI.

**Composites** (ghép primitives, vẫn trung lập nghiệp vụ)
`SearchInput` (icon, clear, debounce) · `FilterGroup` (tiêu đề thu gọn, danh sách checkbox, ô tìm tuỳ chọn, đếm đã chọn) · `ActiveChips` · `StatCard` (dùng cho hero stats **và** dashboard CMS) · `LanguageSwitcher` · `ImageWithFallback` · `KeyValueList` · `DataTable` (CMS) · `PageHeader`.

**Business — website** (`src/features/*/ui`, dùng primitives/composites)
`Topbar` · `SiteHeader` (dropdown Gói dịch vụ 2 tuyến, burger mobile) · `SiteFooter` · `MobileTabBar` (Trang chủ · Trường · Gói dịch vụ · Tài khoản — Yêu thích nằm ở nút ⭐ trên header) · `FloatingContacts` (Zalo, Messenger, Gọi — không có nút AI) · `HeroSection` · `LeadForm` · `PricingCard` + `PricingGrid` · `SchoolCard` (`variant: default|compact`) · `SchoolQuickSearch` · `SchoolFilterPanel` · `SchoolDetail*` · `ProcessSteps` · `ValueCard` · `PartnerLogos` · `CtaBand` · `FavoriteButton` (⭐, dùng ở thẻ + chi tiết) · `BackButton` · `SchoolDetailTabs` · `CompareToggle` (pill) · `CompareCoach` · `CompareTray` (khay đáy màn hình, thu gọn được) · `SchoolPicker` (dialog chọn trường) · `CompareTable` (lưới, mobile không cuộn ngang) · `TuitionAmount` (hiển thị ₩, hover/nhấn giữ hiện VND — **mọi chỗ hiển thị học phí phải dùng component này**) · `ThemeToggle` · `LanguageSwitcher`.

**Business — CMS**: xem `nko-cms-admin` §3; dùng cùng primitives (nền giấy, sidebar than, mục đang mở vạch `brand`, nút primary đồng) để CMS cùng nhận diện.

## 3. Quy tắc viết component
- **Tái sử dụng trước, tạo mới sau**: tìm trong `shared/ui` và `features/*/ui`. Gần đúng → thêm prop/variant (không phá chỗ đang dùng). Không copy component để sửa chút ít.
- Một component một trách nhiệm; tách presentational (nhận dữ liệu qua props) và container (gọi hook). Business component nhận type đã chuẩn hoá, không tự fetch.
- Variant bằng `class-variance-authority` 🟡 + `cn()` (clsx + tailwind-merge) — một cách duy nhất cho toàn dự án.
- Server Component mặc định; `'use client'` chỉ ở lá tương tác.
- Không chữ cứng: nhận qua props hoặc `useTranslations` ở tầng business.
- Accessibility: label cho mọi input, `alt` cho ảnh, focus ring rõ (`brand`), điều hướng bàn phím cho dropdown/sheet/tabs, tương phản WCAG AA (chữ xanh trên nền trắng dùng `brand-ink`/`leaf-ink`, không dùng `sky`/`leaf` cho chữ; nút `brand` chữ trắng; nền `leaf` chữ navy).
- Mỗi primitive/composite có trang xem nhanh `/_dev/ui` (chỉ môi trường local) 🟡.

## 4. Mockup v1.3.0 (`docs/mockup-v1.3.0.html` + `docs/mockup-v1.3.0-mobile.html`)
- Hai file HTML tĩnh (desktop toàn cửa sổ, mobile 390px), mỗi file chứa **toàn bộ màn** (47 màn website + CMS), chọn màn ở thanh "☰ Mockup". Mã nguồn: `_mockup-src/v1.x/` (override CSS/JS trên nguồn mockup-v1 gốc, `build.py`).
- Đây là nguồn giao diện duy nhất cho code v1. `mockup-v1.html` chỉ tham chiếu luồng/tính năng (giống hệt về màn và dữ liệu).

## 4b. Nguyên tắc trải nghiệm (áp dụng mọi màn)
- **Không làm người dùng mất chỗ**: mọi trang con có đường quay lại rõ ràng; quay lại giữ nguyên bộ lọc, trang, vị trí cuộn (trạng thái nằm trên URL).
- **Đổi nội dung tại chỗ thay vì nhảy trang**: nội dung nhiều phần cùng một đối tượng → `Tabs` trong một khung cố định; không dùng anchor scroll kiểu landing page.
- **Hành động phụ không bắt rời trang**: chọn trường so sánh, form tư vấn mở bằng Dialog/Sheet ngay tại chỗ.
- **Hướng dẫn đúng lúc, nói một lần**: gợi ý cho người mới hiện 1 lần, tắt được, nhớ lựa chọn; chữ hướng dẫn thay đổi theo trạng thái (vd. khay so sánh 1/2/3 trường).
- **Mọi thao tác có phản hồi trong 100ms** (pop, toast, đổi nhãn nút); lỗi/giới hạn nói cách khắc phục.
- Trạng thái loading/empty/error có thiết kế riêng như mockup; empty state luôn có hành động tiếp theo.

## 5. Chuyển mockup sang code
1. Đối chiếu từng section; map giá trị CSS → token/Tailwind gần nhất; không tạo token mới khi chưa hỏi. Làm lại **đúng thao tác và animation** của mockup (thời lượng, easing, hành vi sticky, nhãn động), không chỉ đúng hình tĩnh.
2. Bỏ phần chỉ để demo (thanh MOCKUP, nút chọn màn/vai trò, dữ liệu mẫu).
3. Chụp desktop 1440 và mobile 390 so với mockup v1.3.0 trước khi mở PR.

## 6. Không làm
Theme ngoài Sáng/Tối, animation mới ngoài §1, thêm section không có trong MASTER_PROMPT/mockup.
