# CLAUDE.md — NKO (v1.2, cập nhật 07/12/2026)

Điểm vào cho mọi phiên AI làm việc trên repo NKO (website tư vấn du học Hàn Quốc `nko.vn`).

> Ghi chú bản nháp: skill đang ở `skills-draft/`. Sau khi chốt, chuyển cả thư mục vào `.claude/skills/` để Claude Code tự nhận.

## Đọc trước khi làm bất cứ việc gì
1. `MASTER_PROMPT.md` (v1.2) — phạm vi v1, stack, vai trò. Chốt 02/12/2026, thêm Cẩm nang (v1.0, 06/12), Hồ sơ du học (v1.1, chốt 05/12), Cấu hình website + khối chọn gói trang chủ + trang Về chúng tôi (v1.2, 07/12) → được viết code theo đúng phạm vi. Mục 🟡 là chờ Ngọc duyệt: **chưa code**.
   - Giao diện: `docs/mockup-v1.3.0.html` (desktop) + `docs/mockup-v1.3.0-mobile.html` (mobile), mẫu "Đêm Seoul" — mỗi file đủ mọi màn website + CMS. Bo góc mềm 12/8/6px (từ Hồ sơ du học, `radius.css`).
   - Cẩm nang (v1.0): `docs/mockup-v3-cam-nang.html` (website + CMS, desktop + điện thoại).
   - Hồ sơ du học (v1.1): `docs/mockup-v2-ho-so.html`.
   - v1.2 (trang chủ khối chọn gói, Về chúng tôi, Cấu hình website): mockup duyệt dạng artifact — trang chủ v4 https://claude.ai/artifact/JwehXJwDaXxnwZTmDnuVMp, Cấu hình https://claude.ai/artifact/TxPXLhAtUXChvJjd6G5G7Q; bản đã code xem trong `docs/mockupv1-final.html`.
   - Backlog v2: `docs/DE_XUAT_V2.md`. Thiết kế DB: `docs/DATABASE_DESIGN.md` (v1.2).
   - Tài liệu từng màn: `docs/screens/` (đường dẫn, quyền, quy tắc, API, mã nguồn) — sửa màn nào thì cập nhật file của màn đó.
   - Ảnh chụp thật bản đã code: `docs/mockupv1-final.html` (dựng lại bằng script trong project files `nko-final/src/`).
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
├─ docs/       # mockup-v1.3.0 (desktop + mobile), mockup-v3-cam-nang, mockupv1-final (ảnh chụp bản đã code), screens/ (tài liệu từng màn), DATABASE_DESIGN, DE_XUAT_V2, HUONG_DAN_SU_DUNG
├─ skills-draft/   # chuyển vào .claude/skills/ khi chốt
├─ ecosystem.config.js   # pm2
├─ CLAUDE.md · MASTER_PROMPT.md
```

## Lệnh (điền khi khởi tạo code)
- backend: `npm run start:dev` · `npm run build` · `npm run lint` · `npm run test` · `npm run test:e2e` · `npx prisma migrate dev` · `npm run seed` · `npm run openapi:export`
- frontend: `npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm run test` · `npm run api:types` · `npm run i18n:check`
