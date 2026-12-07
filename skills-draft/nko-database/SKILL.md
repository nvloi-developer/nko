---
name: nko-database
description: Quy tắc cơ sở dữ liệu NKO trên Supabase PostgreSQL (Singapore) với Prisma — schema theo docs/DATABASE_DESIGN.md, bảng _translations đa ngôn ngữ, enum, ràng buộc, transaction ACID, index cho tìm trường, migration, seed, RLS, kết nối. Dùng khi tạo/sửa schema, viết migration, seed, truy vấn tìm/lọc trường, thống kê, audit log, phân quyền ở tầng DB, hoặc cấu hình Supabase cho nko.
---

# NKO Database — Supabase Postgres + Prisma (BẢN NHÁP v0.3)

Thiết kế chi tiết (bảng, cột, quan hệ, lý do): **`docs/DATABASE_DESIGN.md`** — đọc trước khi đụng vào schema. Đọc kèm: `nko-scope-guard`, `nko-clean-architecture` (DB chỉ được chạm từ tầng infrastructure), skill `supabase-postgres-best-practices` nếu có.

## 1. Nguyên tắc
- `backend/prisma/schema.prisma` + migration trong git là nguồn sự thật. Không sửa schema trên Supabase Dashboard.
- Chỉ bảng/cột có trong `DATABASE_DESIGN.md`. Cần thêm → hỏi (scope guard) và cập nhật tài liệu trước.
- **Prisma chỉ xuất hiện trong `infrastructure/`** (repository, mapper). Domain/application không import `@prisma/client` — kể cả type. Mapper chuyển row ↔ entity.
- `auth.users` do Supabase Auth quản lý; dữ liệu của mình ở `public.profiles` (1–1).

## 2. Quy ước
- Bảng `snake_case` số nhiều; cột `snake_case`; model Prisma `PascalCase` số ít + `@@map`/`@map`.
- PK `uuid` (`gen_random_uuid()`); bảng log (`audit_logs`, `analytics_events`) dùng `bigint generated always as identity`.
- `created_at`, `updated_at` (`timestamptz`, `@updatedAt`); dữ liệu nội dung có `deleted_at` (soft delete) + `created_by`/`updated_by`.
- Enum Postgres đồng bộ constants (danh sách ở `DATABASE_DESIGN.md` §2).
- **Đa ngôn ngữ**: nội dung hiển thị nằm ở bảng `<entity>_translations`, PK `(entity_id, locale)`, `vi` bắt buộc (kiểm ở use case khi ghi). Không thêm cột `name_ko`, `name_en`.
- Tiền: số nguyên + currency. Học phí lọc/sắp xếp theo `school_programs.annual_tuition_krw`.
- Ràng buộc ở DB: FK, unique, check (`topik_min between 0 and 6`, `major_id` null khi `level = 'LANGUAGE'`, `featured_order` chỉ khi `is_featured`).

## 3. Transaction (ACID)
- Ghi nhiều bảng = một transaction qua `@nestjs-cls/transactional` (`@Transactional()` ở use case, repository dùng `TransactionHost<TransactionalAdapterPrisma>`).
- Audit log ghi **trong cùng transaction** với thay đổi.
- Cập nhật tập con (bản dịch, chương trình, quyền lợi gói, quyền của admin): xoá–chèn hoặc upsert theo id trong cùng transaction; không để trạng thái nửa vời.
- Không gọi HTTP/dịch vụ ngoài trong transaction.
- Dùng unique/FK của DB để chặn race; map lỗi Prisma `P2002` → domain error (409), `P2025` → not found.

## 4. Truy vấn Tìm trường
- Logic chi tiết ở `DATABASE_DESIGN.md` §4.3 "Cách truy vấn Tìm trường": điều kiện chương trình gom trong **một `EXISTS`** để khớp cùng một chương trình.
- Query phức tạp (EXISTS + aggregate min học phí/TOPIK + trigram) viết bằng `prisma.$queryRaw` có tham số (tagged template) trong `PrismaSchoolSearchReader` — **không bao giờ** nối chuỗi SQL.
- Bật extension `pg_trgm` (migration); index GIN trigram trên `school_translations.name`, `schools.korean_name`, `major_translations.name`.
- TOPIK so khớp **đúng mức** (`topik_min = any(...)`); sắp xếp theo `SchoolSort` với biểu thức `ORDER BY` lấy từ map cố định trong code (không bao giờ nối chuỗi từ input).
- Phân trang `limit/offset` (dữ liệu nhỏ); `pageSize` tối đa 50.

## 5. Index tối thiểu
Theo `DATABASE_DESIGN.md` từng bảng. Thêm index mới phải kèm lý do (query nào, EXPLAIN).

## 6. RLS & bảo mật
- **Bật RLS trên mọi bảng `public`**, không tạo policy cho `anon`/`authenticated` với bảng nghiệp vụ → chỉ backend (kết nối bằng role có quyền) truy cập.
- Storage bucket `public-media`: đọc công khai; ghi chỉ qua signed upload URL do backend cấp (sau khi kiểm permission).
- Trigger `on auth.users insert` → tạo `profiles` (role `student`).
- `audit_logs`, `analytics_events`: revoke `update`, `delete` với role ứng dụng (append-only) 🟡.

## 7. Kết nối
- Backend chạy lâu dài (pm2 trên VPS / local) → `DATABASE_URL` dùng Supabase **Supavisor session mode** (port 5432) hoặc kết nối trực tiếp; `connection_limit` ~10. `DIRECT_URL` cho migrate.
- Connection string chỉ ở `.env`, không vào code/git.

## 8. Migration & seed
- Dev: `npx prisma migrate dev --name <ten_mo_ta>`. Production: `npx prisma migrate deploy` chạy tay trên VPS trước khi `pm2 reload` (xem `nko-deployment`).
- Thứ Prisma chưa hỗ trợ (generated column, trigram index, check, trigger, RLS, revoke) → `--create-only` rồi viết SQL bổ sung.
- Không sửa migration đã merge. Migration phá huỷ dữ liệu → Ngọc duyệt.
- Seed (`prisma/seed.ts`, idempotent): permissions từ constants, 13 khu vực + bản dịch, 28 ngành mẫu, 6 gói dịch vụ, trường `[Mẫu]` (`SEED_DEMO_DATA=true`: 74 trường + dữ liệu demo đầy đủ; `false`: 14 trường cho test), trạng thái/giấy tờ hồ sơ, loại bài + bài Cẩm nang mẫu, 3 tài khoản demo từ env `SEED_*`. Code seed ở `prisma/seed/{lib,data,steps}`.

## 9. Supabase Free — lưu ý
Project tạm dừng sau 7 ngày không hoạt động (mở lại trước buổi demo); 500MB DB, 1GB storage; không backup dài hạn → `pg_dump` trước thay đổi lớn và trước khi chuyển production.
