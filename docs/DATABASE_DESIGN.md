# NKO — Thiết kế cơ sở dữ liệu v1 (v1.2)

> Trạng thái: **ĐÃ CHỐT** cùng MASTER_PROMPT v1.2 (07/12/2026): v1 gốc + Cẩm nang (§4.8) + Hồ sơ du học (§4.9) + lead 6 trạng thái (§4.5) + `site_settings` (v1.2). Schema thật ở `backend/prisma/schema.prisma` + migrations là nguồn sự thật nếu có chỗ lệch.
> DB: Supabase PostgreSQL (Singapore). ORM: Prisma. Nguồn sự thật khi code: `backend/prisma/schema.prisma` — file này là bản thiết kế để duyệt.
> Quy ước: bảng `snake_case` số nhiều, cột `snake_case`, khoá chính `uuid` (trừ bảng log dùng `bigint identity`), mọi bảng nghiệp vụ có `created_at`, `updated_at` (`timestamptz`).

---

## 1. Nguyên tắc thiết kế

| Nguyên tắc | Áp dụng |
|---|---|
| **Chuẩn hoá (3NF)** | Dữ liệu không lặp: khu vực, ngành là bảng danh mục; học phí/TOPIK nằm ở chương trình, không chép lên trường. |
| **Đa ngôn ngữ bằng bảng `_translations`** | Mỗi thực thể có nội dung hiển thị có một bảng dịch `(entity_id, locale)` với `vi` bắt buộc, `ko`/`en` tuỳ chọn → thiếu bản dịch thì API fallback `vi`. Thêm ngôn ngữ mới ở v2 không cần đổi schema (chỉ thêm giá trị enum `locale`). |
| **Toàn vẹn ở tầng DB** | Khoá ngoại, `unique`, `check` (vd `topik_min between 0 and 6`, `tuition_amount >= 0`). Không chỉ dựa vào validate ở app. |
| **ACID** | Ghi nhiều bảng (trường + bản dịch + chương trình + audit log) trong **một transaction** (Unit of Work ở backend). |
| **Soft delete cho dữ liệu nghiệp vụ** | `schools`, `majors`, `regions`, `service_packages` có `deleted_at`; dữ liệu đã có lead tham chiếu không bị mất. Log/thống kê thì append-only. |
| **Tiền là số nguyên** | `integer`/`bigint` theo đơn vị nhỏ nhất + `currency`. Không dùng float. |
| **Lọc nhanh** | Index cho mọi cột lọc/sắp xếp của màn Tìm trường; GIN cho tìm kiếm tên (`pg_trgm`). |
| **Audit** | Cột `created_by`/`updated_by` trên bảng nội dung + bảng `audit_logs` lưu trước/sau. |
| **RLS bật trên mọi bảng `public`** | Chỉ backend (role service) truy cập; anon key không đọc/ghi được bảng nghiệp vụ. |

---

## 2. Enum (đồng bộ với constants ở frontend & backend)

| Enum | Giá trị |
|---|---|
| `locale` | `vi`, `ko`, `en` |
| `user_role` | `student`, `admin`, `super_admin` |
| `track` (= loại hồ sơ) | `STUDY_FROM_VN`, `MAJOR_IN_KR` |
| `study_level` | `LANGUAGE`, `COLLEGE`, `BACHELOR`, `MASTER`, `DOCTOR` |
| `program_type` | `LANGUAGE`, `MAJOR` (suy ra từ `study_level`: `LANGUAGE` → `LANGUAGE`, còn lại → `MAJOR`) |
| `school_top_tier` | `TOP1`, `TOP2`, `TOP3` — hạng của trường tại Hàn Quốc, admin chọn khi CRUD trường; null = chưa xếp hạng |
| `school_ownership` | `NATIONAL`, `PUBLIC`, `PRIVATE` |
| `content_status` | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `tuition_period` | `PER_TERM` (khoá tiếng 10 tuần), `PER_SEMESTER`, `PER_YEAR` |
| `intake_month` | `MARCH`, `JUNE`, `SEPTEMBER`, `DECEMBER` |
| `instruction_language` | `KOREAN`, `ENGLISH`, `KOREAN_ENGLISH` |
| `visa_type` | `D4`, `D2` |
| `lead_status` | (v1.1) `NEW` Mới, `CONTACTING` Đang liên hệ, `CONSULTED` Đã tư vấn, `CONSIDERING` Đang cân nhắc, `NURTURE` Chăm sóc dài hạn, `LOST` Không thành, `CONVERTED` Đã tạo hồ sơ (chỉ đặt qua "Tạo hồ sơ") |
| `lead_activity_type` | (v1.1) `CREATED`, `CALL`, `ZALO`, `MEETING`, `EMAIL`, `NOTE`, `STATUS_CHANGE`, `ASSIGN`, `CONVERTED` — loại dòng trong `lead_activities` |
| `lead_source` | `HOME_HERO`, `SERVICE_PACKAGE`, `SCHOOL_DETAIL`, `SCHOOL_COMPARE`, `BLOG_POST` (v1.0); nhập tay (v1.1): `HOTLINE`, `WALK_IN`, `REFERRAL`, `FACEBOOK`, `ZALO`, `OTHER` |
| Hồ sơ du học (v1.1) | `dossier_phase` A–G · `dossier_status_kind` · `dossier_event_type` · `document_requirement` · `dossier_document_status` · `email_outbox_status` — xem §4.9 |
| Cẩm nang (v1.0) | `post_status`, `post_revision_status` — xem §4.8 |
| `audit_action` | `CREATE`, `UPDATE`, `DELETE`, `RESTORE`, `STATUS_CHANGE`, `EXPORT`, `PERMISSION_CHANGE`, `LOGIN` |
| `analytics_event_type` | `PAGE_VIEW`, `SCHOOL_SEARCH`, `SCHOOL_SEARCH_CLICK` (bấm mở trường từ kết quả tìm kiếm), `SCHOOL_VIEW` |

---

## 3. Sơ đồ quan hệ (rút gọn)

```
auth.users 1─1 profiles 1─n user_permissions n─1 permissions
                 │
                 ├─< audit_logs (actor_id)
                 ├─< leads (user_id, nullable)
                 └─< favorite_schools >── schools

regions 1─n region_translations          majors 1─n major_translations
   │                                         │
   └─< schools >─ school_translations        │
          │                                  │
          ├─< school_programs >──────────────┘ (major_id, nullable cho LANGUAGE)
          │       └─< school_program_translations
          ├─< school_scholarships ─< school_scholarship_translations
          ├─< school_media
          └─< lead_interests (school_id, nullable)

service_packages ─< service_package_translations
       └─< service_package_items ─< service_package_item_translations
       └─< lead_interests (service_package_id, nullable)

leads 1─n lead_interests (mỗi lần gửi form = 1 dòng quan tâm; post_id cho bài Cẩm nang)
leads 1─n lead_activities (nhật ký liên hệ)
leads 1─n dossiers ─< dossier_events, ─< dossier_documents ─< dossier_files ─< file_access_logs
dossiers n─1 dossier_statuses (─ guide_post_id → posts) · dossiers ─< email_outbox
document_types ─< document_requirements (track × study_level)
posts ─< post_translations, post_stages, post_schools, post_revisions, post_feedback, saved_posts

analytics_events (độc lập, append-only)
```

---

## 4. Chi tiết bảng

### 4.1 Người dùng, quyền, nhật ký

**`profiles`** — 1–1 với `auth.users` (Supabase Auth quản lý mật khẩu, OAuth).
| Cột | Kiểu | Ràng buộc / ghi chú |
|---|---|---|
| id | uuid | PK, = `auth.users.id`, FK on delete cascade |
| email | text | unique, bản sao để tìm kiếm/xuất Excel |
| full_name | text | not null |
| phone | text | null |
| role | user_role | not null, default `student` |
| profile_type | track | null cho tới khi onboarding (chỉ student) |
| preferred_locale | locale | default `vi` |
| is_locked | boolean | default false |
| last_login_at | timestamptz | null |
| created_at / updated_at | timestamptz | |
- Index: `(role, created_at desc)`, `(profile_type)`.
- Trigger `on auth.users insert` → tạo `profiles` (role `student`). Admin do backend tạo qua Supabase Admin API rồi set role.

**`permissions`** — danh mục quyền, **seed từ constants `PERMISSIONS`** (không sửa tay).
| Cột | Kiểu | Ghi chú |
|---|---|---|
| code | text | PK, dạng `resource:action`, vd `school:create` |
| resource | text | `dashboard`, `school`, `major`, `region`, `service_package`, `lead`, `student`, `audit_log` |
| action | text | `read`, `create`, `update`, `delete`, `export` |
| sort_order | int | thứ tự hiển thị ma trận |
- Danh sách v1 (19 quyền): `dashboard:read` · `school:read|create|update|delete` · `major:read|create|update|delete` · `region:read|create|update|delete` · `service_package:read|create|update|delete` · `lead:read|update|export` · `student:read|update|export` · `audit_log:read`.
- Quản trị viên & Phân quyền **không** nằm trong bảng này — gắn cứng với role `super_admin` (không cấp được cho admin, tránh leo thang quyền).

**`user_permissions`** — quyền cấp cho từng admin.
| Cột | Kiểu | Ghi chú |
|---|---|---|
| user_id | uuid | FK profiles, on delete cascade |
| permission_code | text | FK permissions |
| granted_by | uuid | FK profiles |
| granted_at | timestamptz | default now() |
- PK `(user_id, permission_code)`. Cập nhật quyền = thay toàn bộ tập quyền của user trong 1 transaction + 1 dòng audit `PERMISSION_CHANGE` (before/after).

**`audit_logs`** — append-only, không update/delete.
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | bigint identity | PK |
| actor_id | uuid | FK profiles, null nếu hệ thống |
| actor_email | text | snapshot tại thời điểm thao tác |
| action | audit_action | |
| resource | text | trùng `permissions.resource` hoặc `admin`, `permission`, `auth` |
| resource_id | text | id bản ghi bị tác động |
| summary | text | mô tả ngắn, vd "Đổi trạng thái lead NEW → CONTACTING" |
| changes | jsonb | `{ before: {...}, after: {...} }` — chỉ các field thay đổi; **không** lưu mật khẩu/token |
| ip_address | inet | |
| user_agent | text | |
| created_at | timestamptz | |
- Index: `(created_at desc)`, `(actor_id, created_at desc)`, `(resource, resource_id)`.

### 4.2 Danh mục

**`regions`**: id, `code` (unique: `SEOUL`, `GYEONGGI`, `DAEGU`, `BUSAN`, `OTHER`), sort_order, is_active, timestamps, deleted_at.
**`region_translations`**: region_id, locale, name — PK `(region_id, locale)`.

**`majors`**: id, `slug` (unique), sort_order, is_active, timestamps, deleted_at.
**`major_translations`**: major_id, locale, name — PK `(major_id, locale)`; index trigram trên `name` để tìm trong bộ lọc.

### 4.3 Trường (trọng tâm — phục vụ Tìm trường + Chi tiết trường)

**`schools`** — dữ liệu không phụ thuộc ngôn ngữ.
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid | PK |
| slug | text | unique, URL `/truong-nganh/{slug}` |
| korean_name | text | tên gốc tiếng Hàn (luôn hiển thị) |
| region_id | uuid | FK regions |
| city | text | thành phố/quận |
| address | text | địa chỉ đầy đủ |
| google_maps_url | text | null |
| website_url | text | null |
| ownership | school_ownership | null |
| founded_year | smallint | check 1800–năm hiện tại |
| top_tier | school_top_tier | null = chưa xếp hạng; dùng cho bộ lọc Top tier và sắp xếp "Phù hợp nhất" |
| total_students | int | null |
| international_students | int | null |
| has_dormitory | boolean | default false |
| dormitory_fee_min / dormitory_fee_max | int | KRW / học kỳ, null |
| application_fee | int | KRW, null |
| logo_url / cover_url | text | Supabase Storage |
| is_featured | boolean | default false — nguồn cho API "trường nổi bật" |
| featured_order | smallint | null; thứ tự trong 6 trường nổi bật |
| status | content_status | default `DRAFT`; website chỉ thấy `PUBLISHED` |
| published_at | timestamptz | null |
| sort_order | int | default 0 |
| created_by / updated_by | uuid | FK profiles |
| created_at / updated_at / deleted_at | timestamptz | |
- Index: `(status, is_featured, featured_order)`, `(region_id)`, `(top_tier)`, `(status, sort_order)`, trigram `korean_name`.
- Check: `featured_order is null or is_featured = true`.

**`school_translations`**
| Cột | Kiểu | Ghi chú |
|---|---|---|
| school_id | uuid | FK, cascade |
| locale | locale | |
| name | text | not null — tên theo ngôn ngữ |
| short_description | text | 1–2 câu cho thẻ trường & SEO |
| overview | text | tổng quan (văn bản nhiều đoạn, markdown-lite: đoạn + gạch đầu dòng) |
| highlights | text[] | thế mạnh (gạch đầu dòng) |
| admission_requirements | text | điều kiện tuyển sinh |
| dormitory_info | text | KTX & chi phí sinh hoạt |
| seo_title / seo_description | text | null → sinh từ name/short_description |
- PK `(school_id, locale)`; trigram index trên `name` (tìm từ khoá theo cả 3 ngôn ngữ).

**`school_programs`** — chương trình đào tạo; **đơn vị lọc của màn Tìm trường**.
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid | PK |
| school_id | uuid | FK, cascade |
| level | study_level | |
| program_type | program_type | **generated column** từ `level` |
| major_id | uuid | FK majors; **bắt buộc null khi `level = LANGUAGE`**, not null khi khác (check) |
| tuition_amount | int | ≥ 0 |
| tuition_currency | text | `KRW` (mặc định) |
| tuition_period | tuition_period | |
| annual_tuition_krw | int | **generated/tính trong use case**: quy đổi về năm (PER_TERM ×4, PER_SEMESTER ×2) — dùng cho lọc & sắp xếp học phí |
| topik_min | smallint | 0 = không yêu cầu; check 0–6 |
| duration_months | smallint | null |
| intakes | intake_month[] | kỳ nhập học |
| instruction_language | instruction_language | default `KOREAN` |
| is_active | boolean | default true |
| sort_order | int | |
| timestamps | | |
- Index: `(school_id)`, `(level)`, `(major_id)`, `(annual_tuition_krw)`, `(topik_min)`, `(program_type)`.

**`school_program_translations`**: program_id, locale, `name` (vd "Khoá tiếng Hàn chính quy", tên ngành tuỳ biến), `description`, `notes` (hạn nộp hồ sơ, yêu cầu riêng). PK `(program_id, locale)`.

**`school_scholarships`**: id, school_id, `discount_percent` (smallint null, 0–100), sort_order, timestamps.
**`school_scholarship_translations`**: scholarship_id, locale, `name`, `criteria`, `benefit`. PK `(scholarship_id, locale)`.

**`school_media`**: id, school_id, `url`, `alt_text`, `sort_order`, created_at. (thư viện ảnh)

#### Cách truy vấn Tìm trường (để duyệt logic)
- Trường phải `status = PUBLISHED and deleted_at is null`.
- `regionIds`, `topTiers`: lọc trực tiếp trên `schools` (OR trong nhóm).
- `programTypes`, `levels`, `majorIds`, `tuitionRanges`, `topikLevels`: gom thành **một** điều kiện `EXISTS (select 1 from school_programs p where p.school_id = s.id and p.is_active and <tất cả điều kiện chương trình>)` → đảm bảo khớp cùng một chương trình.
- `topikLevels`: **so khớp đúng mức** — `p.topik_min = any(:topikLevels)`; "Không yêu cầu" = `0`.
- `keyword`: `ILIKE`/trigram trên `school_translations.name` (mọi locale) + `schools.korean_name`.
- Dữ liệu thẻ (học phí từ, TOPIK từ) = `min(annual_tuition_krw)`, `min(topik_min)` của các chương trình active — tính trong query, không lưu trùng.
- Bậc "Sau ĐH" = `MASTER` + `DOCTOR` (map ở tầng application, không phải ở DB).
- Học phí và TOPIK dùng để **sắp xếp** = giá trị nhỏ nhất trong các chương trình **khớp bộ lọc** (không có lọc chương trình thì lấy mọi chương trình active).
- Sắp xếp `RELEVANCE` (mặc định): `top_tier asc nulls last, is_featured desc, min_tuition asc nulls last, min_topik asc nulls last, name asc`. Các lựa chọn khác: `TOP_TIER`, `TUITION_ASC`, `TUITION_DESC`, `TOPIK_ASC`, `TOPIK_DESC`, `NAME_ASC` (enum trong constants, không nhận giá trị lạ).

### 4.4 Gói dịch vụ
**`service_packages`**: id, `code` (unique, vd `VN_BASIC`, `VN_FULL`, `VN_HARD_CASE`, `KR_BASIC`, `KR_FULL`, `KR_PREMIUM`), `track`, `is_highlighted`, `is_published`, `sort_order`, created_by/updated_by, timestamps, deleted_at. Index `(track, is_published, sort_order)`.
**`service_package_translations`**: package_id, locale, `name`, `subtitle` (null), `badge` (null, vd "Phổ biến nhất"), `footnote` (null, v1.1 — dòng chữ dưới nút, vd "Tư vấn & đánh giá hồ sơ miễn phí"; null = ẩn). PK `(package_id, locale)`.
**`service_package_items`**: id, package_id (cascade), `sort_order`.
**`service_package_item_translations`**: item_id, locale, `content`. PK `(item_id, locale)`.
- Không có cột giá (v1 không hiển thị giá — YAGNI). Thêm ở v2 bằng migration.

### 4.4b Cấu hình website (v1.2 — 07/12/2026)
**`site_settings`**: đúng **1 dòng** (`id` smallint = 1, CHECK). `hotline`, `email`, `hours`, `address`, `license` (text, bắt buộc); `zalo`, `messenger`, `facebook`, `kakao` (text null — null = ẩn nút/link; chỉ `https://`); `hero_stats`, `band_stats` (text[], CHECK đúng 4 phần tử, mỗi giá trị ≤ 12 ký tự kiểm ở domain); `updated_by`, `updated_at`. Một bản cho mọi ngôn ngữ; nhãn các con số nằm trong file i18n. Migration `20261207000000_site_settings` tạo dòng mặc định + quyền `setting:read/update`. RLS bật (chỉ backend truy cập).

### 4.5 Lead
**`leads`**
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid | PK |
| full_name | text | not null |
| phone | text | not null |
| track | track | not null |
| study_level | study_level | not null |
| visa_type | visa_type | suy ra từ study_level (domain rule) |
| phone_normalized | text | not null, SĐT chuẩn E.164 (`+84…`, `+82…`) — khoá để gộp |
| source | lead_source | nguồn của **lần gửi đầu tiên** |
| locale | locale | ngôn ngữ lần gửi gần nhất |
| last_interest_at | timestamptz | thời điểm gửi gần nhất (cập nhật khi gộp) |
| status | lead_status | default `NEW` |
| internal_note | text | null |
| consented_at | timestamptz | thời điểm đồng ý chính sách (NĐ 13) |
| user_id | uuid | FK profiles, null (khi học viên đang đăng nhập) |
| email | text | null (v1.1, nhập tay hoặc từ tài khoản — dùng khi tạo hồ sơ) |
| assignee_id | uuid | FK profiles, null (v1.1, người phụ trách do super_admin giao) |
| next_contact_at | date | null (v1.1, hẹn liên hệ; bắt buộc với `CONSIDERING`, `NURTURE`) |
| lost_reason | text | null (v1.1, bắt buộc với `LOST`) |
| created_by | uuid | null (v1.1, admin nhập tay lead; `consented_at` null với lead nhập tay) |
| converted_at | timestamptz | null (v1.1, lúc "Tạo hồ sơ") |
| created_at / updated_at | timestamptz | |
- Index: `(assignee_id, status)`, `(status, created_at desc)`, `(track, created_at desc)`, `(source)`, `(phone_normalized, last_interest_at desc)`.
- `lead_source` thêm (v1.1) nguồn nhập tay `HOTLINE · WALK_IN · REFERRAL · FACEBOOK · ZALO · OTHER` và `BLOG_POST` (v1.0).

**`lead_activities`** (v1.1) — nhật ký liên hệ: `id` bigint, `lead_id` (cascade), `actor_id`, `type` (`CREATED · CALL · ZALO · MEETING · EMAIL · NOTE · STATUS_CHANGE · ASSIGN · CONVERTED`), `from_status`, `to_status`, `note`, `created_at`. Index `(lead_id, created_at desc)`.

**`lead_interests`** — lịch sử quan tâm của một lead (v0.6, Ngọc chốt a+b+c).
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | uuid | PK |
| lead_id | uuid | FK leads, cascade |
| service_package_id | uuid | FK, null |
| school_id | uuid | FK, null (từ trang So sánh: N dòng, mỗi trường 1 dòng, cùng `created_at`) |
| source | lead_source | |
| locale | locale | |
| created_at | timestamptz | |
- Index: `(lead_id, created_at desc)`, `(school_id)`, `(service_package_id)`.
- **Quy tắc gộp** (domain service `LeadMergePolicy`, chạy trong `SubmitLeadUseCase`, **một transaction**):
  1. Chuẩn hoá SĐT → `phone_normalized`; `select pg_advisory_xact_lock(hashtext(phone_normalized))` để hai lần gửi cùng lúc không tạo 2 lead.
  2. Tìm lead có cùng `phone_normalized`, `last_interest_at` trong **`LEAD_MERGE_WINDOW_DAYS = 7`** ngày và lead còn mở (`NEW · CONTACTING · CONSULTED · CONSIDERING · NURTURE`).
  3. Có → thêm dòng `lead_interests`, cập nhật `last_interest_at`, `locale`, họ tên/tuyến/bậc học/visa theo lần gửi mới (giữ `status`, `internal_note`). Không có → tạo lead mới + dòng `lead_interests` đầu tiên.
  4. Lead đã `CONVERTED`/`LOST` hoặc quá 7 ngày → luôn tạo lead mới (đợt tư vấn mới).
- Response chỉ trả `{ ok: true, merged: boolean }` — không lộ thông tin lead cũ cho người gửi.
- Chuyển trạng thái do **domain `Lead`** kiểm, không phải controller (v1.1): đổi tự do giữa 6 trạng thái nhân viên chọn; `CONSIDERING`/`NURTURE` cần `next_contact_at`, `LOST` cần `lost_reason`; `CONVERTED` chỉ qua "Tạo hồ sơ" (tạo `dossiers` trong cùng transaction, lead rời màn Lead).

### 4.6 Trường yêu thích
**`favorite_schools`** — chỉ cho người dùng đã đăng nhập (khách lưu trên trình duyệt, gộp vào đây khi đăng nhập).
| Cột | Kiểu | Ghi chú |
|---|---|---|
| user_id | uuid | FK profiles, cascade |
| school_id | uuid | FK schools, cascade |
| created_at | timestamptz | |
- PK `(user_id, school_id)` → thêm trùng là no-op (idempotent, gộp danh sách khách an toàn bằng `insert … on conflict do nothing` trong một transaction).
- Index `(user_id, created_at desc)`. ✅ Không giới hạn số trường yêu thích mỗi người (Ngọc chốt).
- **So sánh trường không lưu DB** (chỉ trên trình duyệt).

### 4.7 Thống kê
**`analytics_events`** — append-only, ẩn danh.
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | bigint identity | PK |
| type | analytics_event_type | |
| visitor_id | uuid | cookie first-party ẩn danh (1 năm) |
| session_id | uuid | cookie phiên (hết hạn sau 30 phút không hoạt động) |
| path | text | không chứa query nhạy cảm; chỉ path website (không bao giờ `/admin`) |
| locale | locale | |
| school_id | uuid | null; cho `SCHOOL_VIEW`, `SCHOOL_SEARCH_CLICK` |
| metadata | jsonb | cho `SCHOOL_SEARCH`: bộ lọc + số kết quả |
| referrer_host | text | null |
| device_type | text | `mobile`/`desktop`/`tablet` |
| created_at | timestamptz | |
- Index: `(type, created_at)`, `(created_at)`, `(school_id, created_at)` partial where `type in ('SCHOOL_VIEW','SCHOOL_SEARCH_CLICK')`.
- Top 5 trường được tìm kiếm nhiều nhất = đếm `SCHOOL_SEARCH_CLICK` theo `school_id` trong 30 ngày.
- Không lưu IP, không lưu user agent đầy đủ. Bot lọc ở backend trước khi ghi.
- Dashboard đếm bằng truy vấn tổng hợp theo khoảng thời gian (đủ nhanh với lưu lượng v1). 🟡 Khi dữ liệu > vài triệu dòng: thêm bảng tổng hợp ngày `analytics_daily` (v2).

---

### 4.8 Cẩm nang (v1.0 — 06/12/2026)
| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `post_categories` + `_translations` | `code` (unique), `sort_order`; tên VI/KO/EN | 4 loại bài: `guide` Hướng dẫn, `scholarship` Học bổng, `cost` Chi phí, `story` Câu chuyện học viên. Super_admin sửa; không xoá được khi còn bài |
| `posts` | `slug` (unique), `category_id`, `author_id`, `status` (`DRAFT · IN_REVIEW · RETURNED · SCHEDULED · PUBLISHED · ARCHIVED`), `cover_url`, `is_pinned`, `review_note`, `submitted_at`, `reviewed_by/at`, `scheduled_at`, `published_at`, `content_updated_at`, `deleted_at` | Xoá mềm đổi slug thành `deleted-<id>` để giải phóng slug |
| `post_translations` | PK (`post_id`, `locale`): `title`, `summary`, `quick_answers text[]` (≤3), `body jsonb` (Tiptap), `reading_minutes` | VI bắt buộc; thiếu KO/EN = bài ẩn ở ngôn ngữ đó (không fallback). `body` lọc theo whitelist node/mark khi lưu, không lưu HTML |
| `post_stages` | PK (`post_id`, `stage` 1..6), `is_primary` | Chặng cố định trong code (`POST_STAGES`). Không dòng nào = "Kinh nghiệm chung". Partial unique index: tối đa 1 chặng chính/bài |
| `post_schools` | PK (`post_id`, `school_id`), `sort_order` | "Bài viết liên quan" ở trang trường |
| `post_revisions` | PK `post_id`, `status` (`DRAFT · IN_REVIEW · RETURNED · SCHEDULED`), `data jsonb`, `editor_id`, `review_note`, `submitted_at`, `scheduled_at` | Sửa bài đã đăng: bản cũ vẫn hiển thị đến khi duyệt |
| `post_feedback` | `post_id`, `helpful`, `reason` | "Bài này có hữu ích?" ẩn danh, giới hạn tần suất |
| `saved_posts` | PK (`user_id`, `post_id`) | "Đã lưu" của học viên đăng nhập (khách lưu ở trình duyệt) |

Cột thêm: `profiles.nickname / author_title / years_experience / avatar_url` (byline), `lead_interests.post_id` + nguồn `BLOG_POST`, `dossier_statuses.guide_post_id` (bài hướng dẫn theo trạng thái hồ sơ), `analytics_events.post_id` + loại `POST_VIEW`. RLS bật trên mọi bảng mới (truy cập qua backend).

### 4.9 Hồ sơ du học (v1.1 — chốt 05/12/2026)
| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `dossier_statuses` | `name`, `phase` (A–G), `sort_order`, `for_vn`, `for_kr`, `requires_call`, `email_enabled`, `email_subject`, `email_body`, `kind` (`NORMAL · SUCCESS_END · FAIL_END`), `branch_group`, `marks_paid`, `is_setback`, `is_hidden`, `guide_post_id` | Super_admin cấu hình. Mỗi lộ trình dùng các dòng có cờ của mình, theo `sort_order`; hồ sơ mới bắt đầu ở trạng thái đầu tiên. Mỗi lộ trình cần ≥ 1 `SUCCESS_END` + ≥ 1 `FAIL_END`. Đã có hồ sơ dùng → chỉ ẩn, không xoá. `marks_paid` = đạt tới thì bật cờ đã thanh toán (phí dịch vụ NKO, không lưu số tiền) |
| `email_templates` | PK `key` (`NEED_MORE`, `ON_HOLD`, `WITHDRAWN`), `enabled`, `subject`, `body` | Mẫu email không gắn trạng thái. Email chỉ tiếng Việt |
| `dossiers` | `code` (unique, theo năm qua `dossier_code_counters`), `lead_id`, `student_id`, `full_name`, `phone(_normalized)`, `email`, `source`, `track`, `study_level`, `school_id`, `major`, `intake_year/month`, `status_id`, `status_changed_at`, cờ `need_more`, `on_hold`, `paid`, `withdrawn_at/reason`, `closed_at`, `assignee_id`, `previous_dossier_id` (unique — hồ sơ mới liên kết sau khi bị từ chối / trượt visa), `upload_consented_at`, `version` (khoá lạc quan) | Học viên tự liên kết khi đăng nhập đúng email. Admin chỉ thấy hồ sơ được giao |
| `dossier_events` | `dossier_id`, `actor_id`, `by_student`, `type` (`CREATED · STATUS_CHANGE · CALL · EMAIL · NOTE · FLAG · WITHDRAWN · REASSIGNED · RELINKED · DOCUMENT · EDITED`), `from/to_status_id`, `note`, `is_internal`, `meta`, `undone_at` | Lịch sử; ghi chú nội bộ và ghi chú cuộc gọi không hiện cho học viên. Hoàn tác trong 5 phút đặt `undone_at` |
| `document_types` | `name`, `guide`, `form_file_path/name`, `sort_order`, `is_active` | Thư viện giấy tờ chung + biểu mẫu Word tải về |
| `document_requirements` | PK (`track`, `study_level`, `document_type_id`), `requirement` (`REQUIRED · OPTIONAL`) | Bộ giấy tờ theo lộ trình × bậc học; sao chép vào hồ sơ khi tạo |
| `dossier_documents` | `dossier_id`, `document_type_id` (unique cặp), `requirement`, `status` (`MISSING · SUBMITTED · APPROVED · NEEDS_FIX`), `feedback` | Bản sao bộ giấy tờ của từng hồ sơ |
| `dossier_files` | `document_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `uploaded_by`, `by_student`, `deleted_at` | Bucket riêng tư; xem qua link ký 60 giây |
| `file_access_logs` | `file_id`, `actor_id`, `created_at` | Ai đã mở file |
| `email_outbox` | `dossier_id`, `event_id`, `to_email`, `subject`, `body`, `status` (`PENDING · CANCELLED · SENT · FAILED`), `send_after`, `attempts`, `last_error`, `sent_at` | Email chờ 5 phút (cửa sổ hoàn tác) rồi worker gửi qua SMTP; chưa cấu hình SMTP thì nằm chờ |

## 5. Seed dữ liệu
- `permissions`: từ constants `PERMISSIONS` (idempotent upsert).
- `regions`: 13 khu vực (Seoul, Gyeonggi, Daegu, Busan, Incheon, Daejeon, Gwangju, Ulsan, Gangwon, Chungcheong, Jeolla, Jeju, Tỉnh khác) + bản dịch VI/KO/EN.
- `majors`: danh mục ngành mẫu (chờ khách cung cấp danh mục thật).
- `service_packages`: 6 gói theo MASTER_PROMPT §2.3–2.4 (bản `vi`; `ko`/`en` chờ bản dịch).
- `schools`: trường **mẫu, tên có tiền tố `[Mẫu]`** đủ field để demo trang chi tiết, cho tới khi có dữ liệu thật (`SEED_DEMO_DATA=true`: 74 trường, nhân viên, học viên, lead, hồ sơ, bài Cẩm nang, số liệu truy cập 90 ngày — chi tiết `docs/HUONG_DAN_SU_DUNG.md` mục 5; `false`: 14 trường tối thiểu cho test).
- (v1.1) 24 trạng thái hồ sơ (2 lộ trình), 15 loại giấy tờ + bộ giấy tờ, mẫu email cờ; (v1.0) 4 loại bài Cẩm nang.
- Tài khoản demo (super_admin, admin + bộ quyền vận hành, student) — email/mật khẩu đọc từ env `SEED_*`, giá trị mặc định ghi ở `docs/HUONG_DAN_SU_DUNG.md` và `backend/.env.example`.
- Bản dịch KO/EN của dữ liệu seed (khu vực, ngành, gói dịch vụ, trường mẫu): Claude dịch, Ngọc review.

## 6. Migration
- `prisma migrate dev` khi phát triển; `prisma migrate deploy` khi lên production (chạy tay trên VPS trước khi restart pm2).
- Không sửa migration đã merge. Migration phá huỷ dữ liệu phải được Ngọc duyệt.
- Phần Prisma chưa hỗ trợ (generated column, trigram index, check constraint, trigger, RLS) viết bằng SQL trong migration (`--create-only` rồi bổ sung).
