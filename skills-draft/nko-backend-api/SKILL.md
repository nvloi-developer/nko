---
name: nko-backend-api
description: Quy tắc xây dựng backend NestJS của NKO (folder backend/) theo Clean Architecture — cấu trúc module domain/application/infrastructure/presentation, route /api/v1/public và /api/v1/admin, danh sách endpoint tiếng Anh, DTO class-validator + Swagger/OpenAPI, guard Supabase JWT, permission guard, audit log, Excel export, analytics, response/lỗi, rate-limit, cache revalidate. Dùng khi tạo hoặc sửa controller, use case, repository, module, endpoint, guard, interceptor hay bất kỳ file nào trong backend/.
---

# NKO Backend API — backend/ (BẢN NHÁP v0.3)

Đọc kèm (bắt buộc): `nko-clean-architecture` (tầng & SOLID & ACID), `nko-scope-guard`, `nko-database`, `nko-auth`, `nko-code-conventions`.

## 1. Nguyên tắc
- **Một** service NestJS cho website và CMS, tách bằng tiền tố + guard:
  - `/api/v1/public/*` — website (dữ liệu công khai + `/public/me` của học viên).
  - `/api/v1/admin/*` — CMS: bắt buộc đăng nhập, role `admin`/`super_admin`, **và** permission theo từng route.
- Backend là nơi duy nhất truy cập DB. Chỉ tạo endpoint phục vụ màn đã chốt.
- Tên endpoint, query param, field JSON: **tiếng Anh, camelCase** (JSON) / kebab-case (path).

## 2. Cấu trúc
```
backend/src/
├─ main.ts                       # bootstrap, helmet, prefix /api, versioning, swagger (chỉ dev)
├─ app.module.ts
├─ shared/
│  ├─ domain/                    # Entity/ValueObject base, DomainError, Locale, enums, constants (PERMISSIONS…)
│  ├─ application/               # ports dùng chung: AuditLogger, Clock, ContentRevalidator, SpreadsheetExporter, Paginated<T>
│  ├─ infrastructure/            # prisma (PrismaService, TransactionHost), supabase, exceljs exporter, config (zod env), logger
│  └─ presentation/              # guards (SupabaseAuthGuard, RolesGuard, PermissionGuard), decorators (@Public, @RequirePermission, @CurrentActor, @SuperAdminOnly), filters (DomainErrorFilter), interceptors (ResponseEnvelope, Locale), pipes
└─ modules/
   ├─ schools/          # trường + chương trình + học bổng + media
   ├─ catalog/          # regions, majors
   ├─ service-packages/
   ├─ leads/
   ├─ students/         # profiles role student + /public/me + trường yêu thích
   ├─ admins/           # quản trị viên + phân quyền (super_admin)
   ├─ permissions/      # catalog quyền, resolve quyền của actor
   ├─ audit-logs/
   ├─ analytics/        # ghi event + dashboard
   ├─ uploads/          # signed upload URL
   └─ health/
```
Mỗi module theo cấu trúc 4 tầng như `nko-clean-architecture/references/backend-example.md`. Controller public và admin là hai class riêng, dùng chung use case khi nghiệp vụ giống nhau.

## 3. Endpoint v1

**Public** (`/api/v1/public`) — nhận `locale` (query hoặc header) để trả bản dịch
| Method | Path | Use case |
|---|---|---|
| GET | `/schools/featured?limit=6` | `GetFeaturedSchoolsUseCase` |
| GET | `/schools?keyword&regionIds&programTypes&topTiers&levels&majorIds&tuitionRanges&topikLevels&sort&page&pageSize` | `SearchSchoolsUseCase` (mảng truyền dạng lặp `regionIds=a&regionIds=b`; `topikLevels` so khớp đúng mức; `sort` ∈ `SchoolSort`, mặc định `RELEVANCE`) |
| GET | `/schools/compare?slugs=a,b,c` | `CompareSchoolsUseCase` (2–3 trường, trả dữ liệu đã chuẩn hoá theo hàng so sánh) |
| GET | `/schools/{slug}` | `GetSchoolDetailUseCase` (kèm `similarSchools`) |
| GET | `/school-filters` | `GetSchoolFilterOptionsUseCase` (khu vực, ngành, khoảng học phí từ constants) |
| GET | `/service-packages?track=STUDY_FROM_VN` | `ListServicePackagesUseCase` |
| POST | `/leads` | `SubmitLeadUseCase` (rate-limit; Turnstile → v2). Body: thông tin form + `source` + `servicePackageId?` + `schoolIds?` (tối đa `MAX_COMPARE_SCHOOLS`). Trả `{ ok, merged }`. Gộp theo `LeadMergePolicy` (cùng `phone_normalized`, ≤ `LEAD_MERGE_WINDOW_DAYS`, lead còn mở: NEW/CONTACTING/CONSULTED/CONSIDERING/NURTURE) trong 1 transaction + `pg_advisory_xact_lock` — xem DATABASE_DESIGN §4.5 |
| POST | `/analytics/events` | `TrackAnalyticsEventUseCase` (PAGE_VIEW, SCHOOL_SEARCH, SCHOOL_SEARCH_CLICK, SCHOOL_VIEW) |
| GET / PATCH | `/me` | `GetMyProfileUseCase` / `UpdateMyProfileUseCase` |
| POST | `/me/onboarding` | `CompleteOnboardingUseCase` (chọn loại hồ sơ lần đầu) |
| GET | `/me/favorite-schools` | `ListFavoriteSchoolsUseCase` (trả thẻ trường) |
| PUT / DELETE | `/me/favorite-schools/{schoolId}` | `AddFavoriteSchoolUseCase` / `RemoveFavoriteSchoolUseCase` (idempotent) |
| POST | `/me/favorite-schools/merge` | `MergeGuestFavoritesUseCase` (gộp danh sách trên trình duyệt sau khi đăng nhập, một transaction) |

**Admin** (`/api/v1/admin`)
| Method | Path | Permission |
|---|---|---|
| GET | `/auth/me` (profile + role + danh sách permission để dựng menu) | đăng nhập admin |
| GET | `/dashboard/summary?range=today\|7d\|30d` · `/dashboard/trend?days=30` (truy cập + tìm kiếm theo ngày) · `/dashboard/top-searched-schools?days=30&limit=5` | `dashboard:read` |
| GET/POST/PATCH/DELETE | `/schools`, `/schools/{id}` (gồm translations, programs, scholarships, media) · PATCH `/schools/{id}/featured` | `school:*` |
| GET/POST/PATCH/DELETE | `/majors`, `/regions` | `major:*`, `region:*` |
| GET/POST/PATCH/DELETE | `/service-packages` (+ items, reorder) | `service_package:*` |
| GET | `/leads`, `/leads/{id}` (kèm `interests[]` mới nhất trước; danh sách có `interestCount`) | `lead:read` |
| PATCH | `/leads/{id}/status`, `/leads/{id}/note` | `lead:update` |
| GET | `/leads/export` (xlsx, theo bộ lọc) | `lead:export` |
| GET | `/students`, `/students/{id}` · PATCH `/students/{id}/lock` · GET `/students/export` | `student:read/update/export` |
| GET | `/audit-logs` | `audit_log:read` |
| GET/POST/PATCH | `/admins`, `/admins/{id}` · POST `/admins/{id}/reset-password` · PATCH `/admins/{id}/lock` | `@SuperAdminOnly` |
| GET | `/permissions` (catalog nhóm theo resource) | `@SuperAdminOnly` |
| GET/PUT | `/admins/{id}/permissions` (thay toàn bộ tập quyền) | `@SuperAdminOnly` |
| POST | `/uploads/signed-url` | quyền ghi của resource liên quan |

## 4. Validation & hợp đồng API
- Request DTO ở `presentation/dto/*.request.ts` dùng `class-validator` + `class-transformer` + decorator `@nestjs/swagger`; `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- Request DTO có method `toInput()` chuyển sang input thuần của use case → use case không phụ thuộc decorator.
- Response map qua `presenter`, không trả entity/row Prisma trực tiếp.
- `npm run openapi:export` ghi `backend/openapi.json`; frontend sinh type từ file này. Đổi API → chạy lại và commit cùng PR.

## 5. Response & lỗi
- Thành công: `{ data, meta? }` — danh sách `meta: { page, pageSize, total }`.
- Lỗi: `{ error: { code, message, details? } }`. `code` UPPER_SNAKE (`SCHOOL_NOT_FOUND`, `VALIDATION_FAILED`, `PERMISSION_DENIED`, `INVALID_LEAD_TRANSITION`, `RATE_LIMITED`); `message` tiếng Anh cho dev — frontend dịch theo `code`.
- `DomainErrorFilter` map domain error → HTTP (400/401/403/404/409/422/429). Không trả stack trace.

## 6. Phân quyền (chi tiết ở `nko-auth`)
- Guard toàn cục theo thứ tự: `SupabaseAuthGuard` (bỏ qua `@Public`) → `RolesGuard` (route `/admin/*` cần `admin|super_admin`) → `PermissionGuard` (đọc `@RequirePermission(...)`; super_admin luôn qua).
- Quyền của actor do `ResolveActorPermissionsUseCase` đọc từ DB; cache trong bộ nhớ theo user ≤ 30s và **xoá cache ngay khi super_admin đổi quyền** (backend chạy 1 instance pm2 nên cache cục bộ là đủ).
- Mọi route admin **phải** có `@RequirePermission` hoặc `@SuperAdminOnly` — test e2e quét metadata để đảm bảo không route nào bị quên.

## 7. Audit log
- Port `AuditLogger` (application) — cài đặt Prisma ghi `audit_logs` trong transaction hiện tại.
- Use case admin có ghi dữ liệu gọi `audit.record(...)` với `before/after` chỉ gồm field thay đổi; loại bỏ field nhạy cảm.
- Ghi cả: đăng nhập admin (`LOGIN`, từ `/admin/auth/me` lần đầu trong phiên), xuất Excel (`EXPORT`, kèm bộ lọc + số dòng), đổi quyền (`PERMISSION_CHANGE`).

## 8. Xuất Excel
- Port `SpreadsheetExporter` (application) + cài đặt `ExcelJsSpreadsheetExporter` (stream, `WorkbookWriter`) → dùng chung cho Lead và Học viên (Open/Closed: thêm màn xuất chỉ cần định nghĩa cột).
- Định nghĩa cột (key, header i18n theo `locale` của admin, width, formatter) đặt cạnh use case export.
- Tên file `nko-leads-YYYYMMDD-HHmm.xlsx`; giới hạn 50.000 dòng/lần; header `Content-Disposition`.

## 9. Analytics (dashboard)
- `POST /public/analytics/events` nhận `{ type, path, locale, schoolId?, metadata? }`; `visitorId`/`sessionId` đọc từ cookie first-party do frontend đặt.
- Bỏ qua: path bắt đầu `/admin`, user agent bot (danh sách regex trong constants), request thiếu cookie.
- Rate-limit riêng (vd 60 event/phút/visitor). Ghi bất đồng bộ không chặn response (fire-and-forget có bắt lỗi + log).
- `GetDashboardSummaryUseCase` tính theo múi giờ `Asia/Ho_Chi_Minh`: sessions (distinct `session_id`), visitors (distinct `visitor_id`), pageViews, schoolSearches, schoolViews, newLeads, newStudents cho today/7d/30d; `GetDashboardTrendUseCase` (30 ngày, điền 0 cho ngày trống); `GetTopSearchedSchoolsUseCase` (đếm `SCHOOL_SEARCH_CLICK`).

## 10. Cache website (tốc độ)
- Sau khi commit thay đổi nội dung (trường, gói, danh mục), use case gọi port `ContentRevalidator` → cài đặt gửi `POST {FRONTEND_URL}/api/revalidate` với secret + danh sách tag trong `CACHE_TAGS`. Lỗi revalidate chỉ log, không rollback.
- Response public có header `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` 🟡.

## 11. Bảo mật
- `helmet`; CORS chỉ `FRONTEND_URL` (v1 chưa có Nginx → frontend và backend khác cổng, cần bật CORS cho domain frontend; v2 có Nginx cùng domain thì gần như không cần).
- `@nestjs/throttler` toàn cục + giới hạn chặt hơn cho `POST /public/leads` (5/10 phút/IP) và analytics.
- Lấy IP thật từ socket ở v1; v2 có Nginx/Cloudflare thì bật `trust proxy` và đọc `CF-Connecting-IP`.
- User `is_locked` → 403 mọi endpoint cần đăng nhập.
- Log JSON (pino): requestId, route, status, duration; không log body chứa SĐT/email/mật khẩu/token.

## 12. Test
- Unit: domain + use case với in-memory adapter (lọc trường, transition lead, gộp lead: cùng SĐT trong/ngoài 7 ngày, lead CLOSED không gộp, compare N trường → N interests, visa, permission, fallback dịch, audit trong transaction — dùng spy kiểm thứ tự/rollback).
- e2e (supertest, DB Postgres test): `GET /public/schools` các tổ hợp lọc, `POST /public/leads` (tạo mới, gộp lần 2, 2 request song song chỉ ra 1 lead), route admin trả 403 khi thiếu permission, export trả file xlsx hợp lệ.
