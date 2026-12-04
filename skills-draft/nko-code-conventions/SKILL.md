---
name: nko-code-conventions
description: Quy ước code chung cho repo NKO (2 folder frontend/ Next.js và backend/ NestJS) — TypeScript strict, đặt tên tiếng Anh, constants, cấu trúc thư mục, git branch/commit/PR, lint/format, test, review. Dùng khi viết hoặc review bất kỳ code nào trong repo nko, tạo branch, viết commit, mở PR, hoặc thiết lập lint/format/test.
---

# NKO Code Conventions (BẢN NHÁP v0.3)

Áp dụng cho `frontend/` và `backend/`. Mục tiêu: nhiều dev và nhiều phiên AI cùng làm lâu dài mà code vẫn đọc như một người viết. Kiến trúc tầng xem `nko-clean-architecture`; i18n xem `nko-i18n`.

## 1. Ngôn ngữ
- **Tiếng Anh** cho: tên API/endpoint, biến, hàm, class, file, bảng/cột DB, enum, permission code, message key, comment kỹ thuật, commit, branch.
- Chữ hiển thị cho người dùng: chỉ nằm trong `frontend/messages/{vi,ko,en}.json`.
- Từ điển nghiệp vụ (dùng thống nhất ở cả hai folder):
  | Nghiệp vụ | Code |
  |---|---|
  | Du học từ VN / Lên chuyên ngành tại HQ | `Track.STUDY_FROM_VN` / `Track.MAJOR_IN_KR` |
  | Tuyến / loại hồ sơ | `track` / `profileType` |
  | Trường · Chương trình · Ngành · Khu vực | `School` · `SchoolProgram` · `Major` · `Region` |
  | Học bổng của trường | `SchoolScholarship` |
  | Bậc học | `StudyLevel`: `LANGUAGE`, `COLLEGE`, `BACHELOR`, `MASTER`, `DOCTOR` |
  | Loại hình | `ProgramType`: `LANGUAGE`, `MAJOR` |
  | Top tier (hạng trường tại HQ) | `SchoolTopTier`: `TOP1`, `TOP2`, `TOP3` (field `topTier`) |
  | Trường yêu thích · So sánh | `FavoriteSchool` · `compare` |
  | Sắp xếp kết quả | `SchoolSort`: `RELEVANCE`, `TOP_TIER`, `TUITION_ASC`, `TUITION_DESC`, `TOPIK_ASC`, `TOPIK_DESC`, `NAME_ASC` |
  | Gói dịch vụ · Quyền lợi gói | `ServicePackage` · `ServicePackageItem` |
  | Yêu cầu tư vấn | `Lead` (`LeadStatus`, `LeadSource`) |
  | Trường nổi bật | `featured` |
  | Nhật ký thao tác | `AuditLog` |
  | Quyền | `Permission` (`resource:action`) |
  | Lượt truy cập / tìm kiếm | `AnalyticsEvent` (`PAGE_VIEW`, `SCHOOL_SEARCH`, `SCHOOL_VIEW`) |

## 2. Constants — không magic value
Mỗi folder có `src/shared/constants/` (backend: `src/shared/domain/constants/` cho hằng số nghiệp vụ):
- `enums.ts` (Track, StudyLevel, …) — **giá trị giống hệt nhau** ở frontend và backend; frontend ưu tiên lấy từ type OpenAPI sinh ra, hằng số runtime khai báo lại đúng một lần.
- `permissions.ts` — `PERMISSIONS.SCHOOL_CREATE = 'school:create'`, nhóm theo resource để render ma trận.
- `routes.ts` (frontend) — `ROUTES.schoolFinder`, `ROUTES.schoolDetail(slug)`, `ADMIN_ROUTES.*`.
- `api-routes.ts` (frontend) — endpoint backend.
- `currency.ts` (frontend) — `KRW_TO_VND_RATE` (v1 hard-code, ghi ngày cập nhật), `TUITION_RANGES`.
- `compare.ts` — `MAX_COMPARE_SCHOOLS = 3` (trường yêu thích không giới hạn → không có hằng số).
- `lead.ts` (backend domain) — `LEAD_MERGE_WINDOW_DAYS = 7`.
- `site.ts` (frontend) — `SITE_CONTACT` (hotline, email, giờ làm việc, địa chỉ, số GP), `SOCIAL_LINKS`, `FLOATING_CONTACTS` (Zalo, Messenger, Gọi), `HERO_STATS` — **hard-code v1**, v2 chuyển sang module Cấu hình.
- `pagination.ts`, `limits.ts` — `DEFAULT_PAGE_SIZE`, `FEATURED_SCHOOLS_LIMIT = 6`, giới hạn rate-limit, dung lượng upload.
- `cache-tags.ts` — tag revalidate dùng chung giữa backend (gửi) và frontend (nhận).

## 3. TypeScript
- `strict: true`, cấm `any` (dùng `unknown` + thu hẹp). Không `@ts-ignore`; bắt buộc thì `@ts-expect-error` + lý do.
- Frontend lấy type response từ OpenAPI (`openapi-typescript` → `src/shared/api/schema.d.ts`, lệnh `npm run api:types`). Không định nghĩa tay type API.
- Không export default (trừ chỗ framework bắt buộc: `page.tsx`, `layout.tsx`…).
- Hàm public của domain/application có kiểu trả về rõ ràng.

## 4. Đặt tên
- File & thư mục: `kebab-case` (`school-card.tsx`, `search-schools.use-case.ts`).
- Hậu tố theo vai trò (backend): `.entity.ts`, `.vo.ts`, `.use-case.ts`, `.reader.ts`/`.writer.ts` (port), `.repository.ts`, `.controller.ts`, `.request.ts`, `.presenter.ts`, `.module.ts`, `.spec.ts`.
- React component `PascalCase`; hook `useXxx`; hằng số `UPPER_SNAKE_CASE`; boolean `is/has/can…`.
- DB: bảng `snake_case` số nhiều, cột `snake_case`; Prisma model `PascalCase` số ít + `@@map`/`@map`.
- URL website (tiếng Việt không dấu): `/truong-nganh`, `/truong-nganh/[slug]`, `/goi-dich-vu/du-hoc-tu-vn`, `/goi-dich-vu/len-chuyen-nganh`, `/tai-khoan`, `/dang-nhap`, `/dang-ky`. CMS: `/admin/...` tiếng Anh.
- Endpoint API tiếng Anh, danh từ số nhiều, kebab-case: `/api/v1/public/schools/featured`, `/api/v1/admin/service-packages`.

## 5. Format & lint
- Prettier (singleQuote, semi, printWidth 100, trailingComma all); ESLint + `eslint-plugin-boundaries` (hoặc `import/no-restricted-paths`) **chặn import sai tầng** theo `nko-clean-architecture` §1.
- Import: thư viện → alias nội bộ (`@/shared`, `@/features`, `@/modules`) → tương đối.
- Husky + lint-staged trước commit. CI (GitHub Actions, khi mở PR): `lint` → `typecheck` → `test` → `build` cho từng folder; `i18n:check` cho frontend.

## 6. Git
- `main` luôn build được. Nhánh: `feat/<scope>-<mo-ta>`, `fix/…`, `chore/…`, `docs/…`, `refactor/…`.
- **Conventional Commits**: `feat(frontend): add school filter panel`, `fix(backend): enforce lead status transition`. Scope: `frontend`, `backend`, `admin`, `db`, `i18n`, `infra`, `docs`.
- PR nhỏ (< 400 dòng lý tưởng), 1 PR = 1 mục MASTER_PROMPT. Mô tả: mục MASTER_PROMPT, ảnh chụp (UI, cả 3 ngôn ngữ nếu đổi chữ), cách test, ❓ phát sinh, checklist kiến trúc.
- Squash merge. Không force-push `main`. Không commit `.env*` (chỉ `.env.example`). Mật khẩu tài khoản demo được phép có trong `docs/HUONG_DAN_SU_DUNG.md` và `.env.example`; key thật thì không.

## 7. Test
- Backend: unit test domain + use case (repository in-memory) — bắt buộc cho: logic lọc trường (Sau ĐH, TOPIK đúng mức, khớp cùng chương trình, khoảng học phí, thứ tự sắp xếp), gộp yêu thích khách → tài khoản, chuyển trạng thái lead, gộp lead cùng SĐT trong 7 ngày, suy ra visa, kiểm quyền, fallback bản dịch, audit log trong transaction. e2e (supertest) cho route chính + route admin bị chặn khi thiếu quyền.
- Frontend: unit test logic thuần (`school-filters`, formatter), component có logic (filter panel, lead form, PermissionGate); Playwright cho luồng: gửi lead, tìm trường + lọc, xem chi tiết, đổi ngôn ngữ, đăng ký/đăng nhập, admin không có quyền không thấy menu.
- Test không gọi Supabase thật — DB test local (Docker Postgres) hoặc in-memory.

## 8. Lỗi & log
- Không nuốt lỗi. Domain error có kiểu → filter map sang HTTP + `error.code`.
- Log JSON có `requestId`; **không log SĐT, email, token, mật khẩu**.

## 9. Review checklist
- [ ] Đúng mục MASTER_PROMPT, không thừa (`nko-scope-guard`)
- [ ] Đúng tầng, không import sai, tái sử dụng sẵn có (`nko-clean-architecture`)
- [ ] Không magic value; constants/enum/permission dùng chung
- [ ] Chữ qua i18n đủ 3 ngôn ngữ (`nko-i18n`)
- [ ] Type an toàn, không `any`
- [ ] Loading / empty / error; responsive; hiệu năng
- [ ] Thao tác admin: kiểm quyền + audit log + transaction
- [ ] Test cho logic mới; CI xanh
