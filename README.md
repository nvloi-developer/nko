# nko.vn v1

Website tư vấn du học Hàn Quốc (vi / ko / en) + CMS quản trị. Giao diện theo mockup v1.3.0 "Đêm Seoul".

| Thư mục | Nội dung |
|---|---|
| [`backend/`](backend/README.md) | API NestJS 11 + Prisma, Supabase Postgres (Singapore) |
| [`frontend/`](frontend/README.md) | Next.js 15 (App Router): website công khai + CMS `/admin` |
| [`docs/HUONG_DAN_SU_DUNG.md`](docs/HUONG_DAN_SU_DUNG.md) | Cài đặt, cấu hình Supabase, chạy local, tài khoản demo |
| [`docs/screens/`](docs/screens/README.md) | Tài liệu từng màn hình (website + CMS) |
| `ecosystem.config.js` | Chạy 2 app bằng PM2 sau khi build |

Chạy nhanh (chi tiết xem hướng dẫn):

```bash
cd backend && npm ci && cp .env.example .env   # điền DB password + service role key
npm run seed && npm run start:dev              # http://localhost:4000/api/v1
cd ../frontend && npm ci && cp .env.example .env.local
npm run dev                                    # http://localhost:3000 · CMS: /admin
```
