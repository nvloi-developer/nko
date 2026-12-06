# CLAUDE.md — NKO (v0.9, đã chốt 02/12/2026)

Điểm vào cho mọi phiên AI làm việc trên repo NKO (website tư vấn du học Hàn Quốc `nko.vn`).

> Ghi chú bản nháp: skill đang ở `skills-draft/`. Sau khi chốt, chuyển cả thư mục vào `.claude/skills/` để Claude Code tự nhận.

## Đọc trước khi làm bất cứ việc gì
1. `MASTER_PROMPT.md` — phạm vi v1, stack, vai trò. Trạng thái: **ĐÃ CHỐT — 02/12/2026** → được viết code theo đúng phạm vi.
   - Giao diện: `docs/mockup-v1.3.0.html` (desktop) + `docs/mockup-v1.3.0-mobile.html` (mobile), mẫu "Đêm Seoul" — mỗi file đủ mọi màn website + CMS.
   - Cẩm nang (v1.0): `docs/mockup-v3-cam-nang.html` (website + CMS, desktop + điện thoại).
2. Hai skill áp dụng cho MỌI task:
   - `nko-scope-guard` — làm đúng phạm vi.
   - `nko-clean-architecture` — làm đúng kiến trúc (Clean Architecture, SOLID, ACID, tái sử dụng).
3. Skill theo mảng:
   | Task | Skill |
   |---|---|
   | Website (`frontend/src/app/[locale]`, `features/*`), gồm Tìm trường, So sánh, Yêu thích, theme Sáng/Tối | `nko-frontend` + `nko-ui-design-system` + `nko-i18n` |
   | CMS (`frontend/src/app/admin`, `features/admin`) | `nko-cms-admin` + `nko-ui-design-system` |
   | Component / tokens dùng chung (`frontend/src/shared/ui`) | `nko-ui-design-system` |
   | Chữ hiển thị, đổi ngôn ngữ, nội dung đa ngôn ngữ | `nko-i18n` |
   | Backend NestJS (`backend/`) | `nko-backend-api` |
   | Schema, migration, seed, query | `nko-database` + `docs/DATABASE_DESIGN.md` |
   | Đăng nhập, role, phân quyền chi tiết | `nko-auth` |
   | Chạy local, build, deploy VPS/pm2, env | `nko-deployment` |
   | Quy ước code, git, test, review | `nko-code-conventions` |

## Luật ngắn
- Không tự sinh tính năng/màn hình/field/API/permission ngoài MASTER_PROMPT. Chưa rõ → hỏi. Ý tưởng → `docs/DE_XUAT_V2.md`.
- Mọi code theo Clean Architecture; tái sử dụng component/hook/use case/constants sẵn có trước khi viết mới.
- Tên API, biến, bảng, enum, commit: tiếng Anh. Chữ hiển thị: file message VI/KO/EN.
- Không commit secret thật (key Supabase, service role…). Mật khẩu **tài khoản demo** được phép nằm trong `docs/HUONG_DAN_SU_DUNG.md` và `backend/.env.example` (Ngọc chốt; đổi/xoá khi deploy production).
- Không đổi stack, không thêm thư viện lớn khi chưa duyệt.
- Trả lời Ngọc bằng tiếng Việt.

## Cấu trúc repo
```
nko/
├─ frontend/   # Next.js: website nko.vn + CMS /admin
├─ backend/    # NestJS: /api/v1/public/*, /api/v1/admin/*
├─ docs/       # mockup-v1.3.0 (desktop + mobile), DATABASE_DESIGN, DE_XUAT_V2, HUONG_DAN_SU_DUNG, ADR
├─ .claude/skills/
├─ ecosystem.config.js   # pm2
├─ CLAUDE.md · MASTER_PROMPT.md
```

## Lệnh (điền khi khởi tạo code)
- backend: `npm run start:dev` · `npm run build` · `npm run lint` · `npm run test` · `npm run test:e2e` · `npx prisma migrate dev` · `npm run seed` · `npm run openapi:export`
- frontend: `npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm run test` · `npm run api:types` · `npm run i18n:check`
