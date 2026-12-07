---
name: nko-deployment
description: Quy tắc môi trường và triển khai NKO — chạy local khi phát triển (frontend :3000, backend :4000, Supabase Singapore), build và deploy thủ công lên VPS bằng pm2 cho nko.vn (Nginx/Cloudflare để v2), biến môi trường, migration khi deploy, checklist demo và rollback. Dùng khi cấu hình chạy local, build, deploy, pm2, Nginx, domain nko.vn, biến môi trường, hoặc hỏi về hạ tầng của nko.
---

# NKO Deployment (BẢN NHÁP v0.3)

✅ Đã chốt: **phát triển chạy hoàn toàn trên máy local của Ngọc**; **production** trên VPS khách cấp sau buổi demo, Ngọc deploy **thủ công**: build → copy folder đã build → chạy bằng **pm2**. Supabase region Singapore. Domain `nko.vn`.
⛔ Không dùng Vercel, không auto-deploy. Không đăng ký dịch vụ trả phí khi chưa duyệt.

## 1. Local (phát triển)
| Thành phần | Lệnh | Cổng |
|---|---|---|
| backend | `cd backend && npm install && npx prisma migrate dev && npm run seed && npm run start:dev` | 4000 |
| frontend | `cd frontend && npm install && npm run api:types && npm run dev` | 3000 |
| DB/Auth/Storage | Supabase project dev (Singapore) | — |
- `frontend/.env.local`: `API_INTERNAL_URL=http://localhost:4000`, `NEXT_PUBLIC_API_URL=http://localhost:4000` (local khác origin → backend bật CORS cho `http://localhost:3000`).
- Ghi lệnh đầy đủ trong `README.md` ở root và mỗi folder.

## 2. Sơ đồ production (VPS)
> **v1 (Ngọc chốt):** chỉ VPS + pm2 (2 process `nko-frontend` :3000, `nko-backend` :4000, backend bật CORS cho domain frontend). ⛔ **Nginx + Cloudflare (SSL, CDN, Turnstile) làm ở v2** — sơ đồ và cấu hình dưới đây giữ làm tài liệu cho v2.
```
Người dùng ─► Cloudflare (DNS, SSL, CDN, Turnstile) ─► VPS: Nginx :443/:80
                                                     ├─ nko.vn/*        → 127.0.0.1:3000  (pm2: nko-frontend, Next standalone)
                                                     └─ nko.vn/api/*    → 127.0.0.1:4000  (pm2: nko-backend, NestJS)
                                                   Supabase (Singapore): Postgres + Auth + Storage
```
- Cùng domain → không cần CORS, cookie đơn giản. Server Next gọi backend qua `127.0.0.1:4000` (nhanh, không ra internet).
- Cloudflare: bản ghi A `nko.vn` + `www` → IP VPS (proxy bật); SSL mode **Full (strict)** với Cloudflare Origin Certificate trên Nginx 🟡 (hoặc certbot nếu không dùng Cloudflare).
- 🟡 VPS tối thiểu: 2 vCPU, 2–4GB RAM, Ubuntu 22.04/24.04 LTS, Node 20 LTS, Nginx, pm2. Nên ở Singapore/Việt Nam để gần người dùng và Supabase.

## 3. Build & deploy thủ công
Trên máy build (local):
```bash
# backend
cd backend && npm ci && npm run build            # → dist/
# frontend (next.config: output: 'standalone')
cd frontend && npm ci && npm run build           # → .next/standalone, .next/static, public
```
Copy lên VPS (`/var/www/nko/releases/<YYYYMMDD-HHmm>/`): `backend/{dist,package.json,package-lock.json,prisma}`, `frontend/.next/standalone` + `.next/static` + `public` (đặt `static` và `public` vào trong standalone theo hướng dẫn Next). Trên VPS:
```bash
cd /var/www/nko/releases/<ver>/backend && npm ci --omit=dev && npx prisma migrate deploy
ln -sfn /var/www/nko/releases/<ver> /var/www/nko/current
pm2 reload ecosystem.config.js --update-env && pm2 save
```
- Script `scripts/deploy.sh` (rsync + lệnh trên) để giảm thao tác tay 🟡.
- Giữ 3 release gần nhất → **rollback** = trỏ lại symlink `current` + `pm2 reload` (migration phá huỷ cần kế hoạch rollback riêng trong PR).
- `.env` production đặt ở `/var/www/nko/shared/{backend,frontend}.env`, symlink vào release; không nằm trong repo.

## 4. pm2 (`ecosystem.config.js` ở root repo)
```js
module.exports = {
  apps: [
    { name: 'nko-backend', cwd: '/var/www/nko/current/backend', script: 'dist/main.js',
      instances: 1, exec_mode: 'fork', env: { NODE_ENV: 'production', PORT: 4000 }, max_memory_restart: '512M' },
    { name: 'nko-frontend', cwd: '/var/www/nko/current/frontend', script: 'server.js',
      instances: 1, exec_mode: 'fork', env: { NODE_ENV: 'production', PORT: 3000, HOSTNAME: '127.0.0.1' }, max_memory_restart: '768M' },
  ],
};
```
- Backend chạy **1 instance** (cache quyền trong bộ nhớ đúng; đủ cho lưu lượng v1). Tăng instance ở v2 → chuyển cache quyền sang Redis/không cache.
- IP người dùng: backend tin proxy trên máy (`trust proxy = loopback`) và đọc `X-Forwarded-For`. Next.js chuyển tiếp header này nhưng **không tự thêm**, nên khi chưa có Nginx/Cloudflare mọi request từ trình duyệt dùng chung IP 127.0.0.1 (rate-limit dùng chung). Khi có Nginx: `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` cho cả `location /api/` và `location /`.
- `pm2 startup` + `pm2 save` để tự chạy lại khi VPS khởi động; `pm2 install pm2-logrotate`.

## 5. Nginx (rút gọn) — ⛔ v2
- `server_name nko.vn www.nko.vn;` redirect `www` → apex, HTTP → HTTPS.
- `location /api/ { proxy_pass http://127.0.0.1:4000; }` · `location /_next/static/ { … expires 1y; immutable }` · `location / { proxy_pass http://127.0.0.1:3000; }`.
- Header `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Real-IP`; bật gzip/brotli; `client_max_body_size 5m`.

## 6. Biến môi trường
Mỗi folder có `.env.example` (commit, không giá trị thật). Validate bằng zod lúc khởi động — thiếu biến thì dừng với thông báo rõ.
| Biến | Folder | Bí mật |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` (`https://nko.vn`) | frontend | không |
| `NEXT_PUBLIC_API_URL` (prod: `/api`) · `API_INTERNAL_URL` (`http://127.0.0.1:4000`) | frontend | không |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | frontend | không (an toàn nhờ RLS) |
| `REVALIDATE_SECRET` | frontend + backend | **có** |
| `PORT`, `FRONTEND_URL`, `CORS_ORIGINS` | backend | không |
| `DATABASE_URL`, `DIRECT_URL` | backend | **có** |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWKS_URL` | backend | **có** (service role) |
| `SEED_SUPER_ADMIN_*`, `SEED_DEMO_ADMIN_*`, `SEED_DEMO_STUDENT_*` | backend (chỉ khi seed) | demo: giá trị mặc định ghi sẵn trong `.env.example` (Ngọc chốt); production: đổi |
Biến bí mật không bao giờ có tiền tố `NEXT_PUBLIC_`.

## 7. CI (không deploy) ✅
GitHub Actions khi mở PR: cho từng folder `npm ci` → `lint` → `typecheck` → `test` → `build`; frontend thêm `i18n:check`. Không có bước deploy.

## 8. Checklist trước buổi demo / trước khi lên production
- [ ] Supabase project đang chạy (không bị pause), đã seed
- [ ] Đăng nhập Google chạy trên domain đang demo (redirect URL đúng)
- [ ] Gửi form lead → thấy trong CMS; tìm trường + xem chi tiết → số liệu dashboard tăng
- [ ] 3 tài khoản demo đăng nhập được; admin demo chỉ thấy đúng menu được cấp
- [ ] Đổi ngôn ngữ VI/KO/EN trên mọi trang
- [ ] Lighthouse mobile ≥ 90 các trang chính
- [ ] Môi trường chưa chính thức đặt `noindex`; không còn `alert()`/dải "bản mockup"
- [ ] `docs/HUONG_DAN_SU_DUNG.md` cập nhật đúng tài khoản demo
- [ ] **Trước production**: đổi mật khẩu hoặc xoá tài khoản demo, xoá mật khẩu demo khỏi `HUONG_DAN_SU_DUNG.md`/`.env.example`

## 9. Không làm khi chưa được duyệt
Nâng gói trả phí, thêm dịch vụ giám sát/analytics trả phí, thay đổi DNS khi chưa có xác nhận của khách, chạy migration phá huỷ trên production.
