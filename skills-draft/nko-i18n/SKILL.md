---
name: nko-i18n
description: Quy tắc đa ngôn ngữ VI/KO/EN của NKO — next-intl, cấu trúc message, routing theo locale, constants, nội dung CMS nhiều ngôn ngữ qua bảng _translations, fallback tiếng Việt, format ngày/tiền. Dùng khi thêm hoặc sửa bất kỳ chữ hiển thị nào, nút đổi ngôn ngữ, trang mới, field nội dung trong CMS, API trả dữ liệu theo ngôn ngữ, hoặc khi thấy chuỗi tiếng Việt viết cứng trong code.
---

# NKO i18n — VI / KO / EN (BẢN NHÁP v0.3)

✅ v1 hỗ trợ **3 ngôn ngữ: `vi` (mặc định), `ko`, `en`** cho website `nko.vn`. ✅ **Claude tự dịch KO/EN** (giao diện + dữ liệu seed) khi code; Ngọc review sau — dịch tự nhiên theo ngữ cảnh du học, không dịch máy từng chữ; thuật ngữ cố định (TOPIK, D-4, D-2, tên trường tiếng Hàn) giữ nguyên. Khách có hai nhóm học viên (ở VN và ở Hàn), nên tiếng Hàn và tiếng Anh là yêu cầu thật, không phải trang trí. Mọi chuỗi đi qua i18n ngay từ đầu để không phải sửa lại hàng trăm component về sau.

## 1. Constants (một nơi duy nhất)
`frontend/src/shared/config/i18n.ts` và `backend/src/shared/domain/locale.ts` (cùng giá trị):
```ts
export const LOCALES = ['vi', 'ko', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALE_LABELS: Record<Locale, string> = { vi: 'Tiếng Việt', ko: '한국어', en: 'English' };
export const LOCALE_SHORT: Record<Locale, string> = { vi: 'VI', ko: 'KO', en: 'EN' };
export const LOCALE_HTML_LANG: Record<Locale, string> = { vi: 'vi-VN', ko: 'ko-KR', en: 'en' };
```
Thêm ngôn ngữ ở v2 = thêm giá trị ở đây + file message + enum DB (Open/Closed).

## 2. Routing (website)
- `next-intl` với `localePrefix: 'as-needed'`: `vi` không tiền tố (`/truong-nganh`), `ko` → `/ko/truong-nganh`, `en` → `/en/truong-nganh`.
- Slug đường dẫn giữ nguyên tiếng Việt cho cả 3 ngôn ngữ (đơn giản, một bộ route) 🟡.
- Nút đổi ngôn ngữ giữ nguyên trang hiện tại + query; lưu lựa chọn vào cookie `NEXT_LOCALE`; học viên đăng nhập thì cập nhật `profiles.preferred_locale`.
- `<html lang>` theo `LOCALE_HTML_LANG`; `hreflang` alternate cho mọi trang public; sitemap có cả 3 ngôn ngữ.
- `/admin` **không** nằm dưới `[locale]`; ✅ CMS v1 chỉ tiếng Việt nhưng vẫn lấy chữ từ message namespace `admin`.

## 3. Message files
```
frontend/messages/
├─ vi.json   # nguồn chuẩn — đủ mọi key
├─ ko.json
└─ en.json
```
- Namespace theo khu vực: `common`, `nav`, `home`, `schoolFinder`, `schoolDetail`, `packages`, `leadForm`, `auth`, `account`, `errors`, `validation`, `enums`, `admin`.
- Key tiếng Anh, camelCase, theo ngữ nghĩa: `schoolFinder.filters.tuition.title`, không theo vị trí (`text1`).
- Nhãn enum dịch qua namespace `enums`: `enums.studyLevel.BACHELOR`, `enums.track.STUDY_FROM_VN`, `enums.leadStatus.NEW` — component không tự viết switch-case nhãn.
- Nội dung marketing hard-code (hero, quy trình, vì sao chọn NKO, số liệu) cũng nằm trong message, không viết trong JSX.
- Mọi key mới phải có đủ bản `ko`/`en` ngay trong cùng PR (Claude dịch); chỗ chưa chắc nghĩa ghi vào `docs/i18n-review.md` để Ngọc xem; script `npm run i18n:check` báo key thiếu/thừa giữa 3 file (chạy trong CI).
- Thông báo lỗi từ API: backend trả `error.code`; frontend dịch `errors.<CODE>`. Backend không trả câu chữ hiển thị.

## 4. Nội dung từ CMS (dữ liệu nhiều ngôn ngữ)
- Mỗi thực thể có bảng `<entity>_translations (entity_id, locale, ...)` — xem `docs/DATABASE_DESIGN.md`.
- `vi` **bắt buộc** khi tạo/sửa; `ko`/`en` tuỳ chọn.
- API public nhận `locale` (query `?locale=` hoặc header `Accept-Language` do frontend gửi), trả **một** bản đã chọn: ưu tiên locale yêu cầu → fallback `vi`. Logic fallback viết **một lần** ở backend (`pickTranslation`), không lặp ở từng use case.
- API admin trả đủ mọi bản dịch để CMS hiển thị form tab `VI | KO | EN` (component dùng chung `TranslationTabs`, hiển thị dấu ● ở tab còn thiếu).

## 5. Format
- Ngày giờ, số, tiền: dùng formatter của `next-intl` (`useFormatter`) với locale hiện tại. Không tự nối chuỗi.
- Tiền: học phí luôn ở **KRW/năm** (`₩7,200,000`); component `TuitionAmount` hiện thêm VND khi hover/nhấn giữ, tính bằng `KRW_TO_VND_RATE` trong constants, ghi rõ "tỉ giá tham khảo" (dịch đủ 3 ngôn ngữ).
- Múi giờ hiển thị CMS: `Asia/Ho_Chi_Minh`.

## 6. Checklist
- [ ] Không còn chuỗi hiển thị viết cứng trong component (kể cả `alt`, `aria-label`, placeholder, title SEO).
- [ ] Key mới có ở cả `vi.json`, `ko.json`, `en.json`.
- [ ] Trang mới có `generateMetadata` theo locale + hreflang.
- [ ] Field nội dung mới trong CMS nằm ở bảng `_translations`, không ở bảng gốc.
