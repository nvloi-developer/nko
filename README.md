# NKO — Website tư vấn du học Hàn Quốc (nko.vn)

> Giai đoạn hiện tại: tài liệu v1.2 (07/12/2026: v1 + Cẩm nang + Hồ sơ du học + Cấu hình website), giao diện mockup v1.3.0 → **đã code xong, chạy được trên máy local**.

| Tài liệu | Nội dung |
|---|---|
| [MASTER_PROMPT.md](MASTER_PROMPT.md) | Phạm vi v1, stack, nguyên tắc (nguồn sự thật) |
| [CLAUDE.md](CLAUDE.md) | Điểm vào cho AI, bảng skill theo mảng |
| [docs/HUONG_DAN_SU_DUNG.md](docs/HUONG_DAN_SU_DUNG.md) | **Cài đặt & chạy local**, cấu hình Supabase, **tài khoản demo**, cách dùng website + CMS |
| [docs/screens/](docs/screens/README.md) | Tài liệu từng màn hình (12 nhóm màn website + 18 nhóm màn CMS): quyền, quy tắc, API, mã nguồn |
| [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) | Thiết kế cơ sở dữ liệu |
| [docs/DE_XUAT_V2.md](docs/DE_XUAT_V2.md) | Backlog v2 |
| [docs/mockup-v1.3.0.html](docs/mockup-v1.3.0.html) · [docs/mockup-v1.3.0-mobile.html](docs/mockup-v1.3.0-mobile.html) | Mockup v1.3.0 "Đêm Seoul" (desktop · mobile) — nguồn giao diện |
| [docs/mockup-v3-cam-nang.html](docs/mockup-v3-cam-nang.html) | Mockup Cẩm nang (website + CMS) |
| [docs/mockupv1-final.html](docs/mockupv1-final.html) | Ảnh chụp thật mọi màn của bản đã code (07/12/2026), đặt cạnh mockup đã duyệt |
| `skills-draft/` | 11 skill quy tắc (chuyển vào `.claude/skills/` khi chốt) |

## Mã nguồn

| Thư mục | Nội dung |
|---|---|
| [`backend/`](backend/README.md) | API NestJS 11 + Prisma, Supabase Postgres (Singapore) — cổng 4000, `/api/v1` |
| [`frontend/`](frontend/README.md) | Next.js 15: website vi/ko/en + CMS `/admin` — cổng 3000 |
| `ecosystem.config.js` | Chạy 2 app bằng PM2 sau khi build |
| `.github/workflows/ci.yml` | CI: typecheck, lint, test, build |

Chạy nhanh (chi tiết ở hướng dẫn): chạy **backend trước** (`cd backend && npm ci && npm run start:dev`), rồi frontend (`cd frontend && npm ci && npm run dev`). Cần `backend/.env` và `frontend/.env.local` (xem `.env.example`).
