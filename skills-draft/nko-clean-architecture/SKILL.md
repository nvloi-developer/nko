---
name: nko-clean-architecture
description: Kiến trúc bắt buộc cho mọi code NKO — Clean Architecture (domain / application / infrastructure / presentation), SOLID, DRY/KISS/YAGNI, ACID với Unit of Work, tái sử dụng component, quy tắc phụ thuộc cho cả backend NestJS và frontend Next.js. Dùng cho MỌI task viết, sửa, refactor hay review code trong frontend/ hoặc backend/ của nko, kể cả thay đổi nhỏ, khi tạo module/feature/component mới, hoặc khi phân vân đặt code ở đâu.
---

# NKO Clean Architecture (BẢN NHÁP v0.3)

Đây là chuẩn kỹ thuật của một principal engineer cho dự án NKO. Dự án sống lâu (v1 demo → v2 blog, cẩm nang, tính chi phí, thêm quyền, thêm ngôn ngữ…), nhiều người và nhiều phiên AI cùng sửa. Kiến trúc tốt ở đây có một mục đích thực tế: **thêm tính năng v2 mà không phải sửa lõi v1, và sửa một chỗ không làm vỡ chỗ khác.** Mọi quy tắc dưới đây phục vụ mục đích đó; khi một quy tắc làm code phức tạp hơn mà không đem lại lợi ích này, ưu tiên KISS và ghi lý do trong PR.

Đọc kèm: `nko-scope-guard` (làm đúng phạm vi), `nko-backend-api`, `nko-frontend`, `nko-code-conventions`. Ví dụ code đầy đủ: `references/backend-example.md`, `references/frontend-example.md`.

## 1. Quy tắc phụ thuộc (Dependency Rule)

```
presentation ──► application ──► domain
      │               ▲
      └──► infrastructure (cài đặt port của application)
```

| Tầng | Chứa | Được import | Cấm import |
|---|---|---|---|
| **domain** | Entity, Value Object, domain error, domain rule thuần (vd `Lead.changeStatus`, `VisaType.fromStudyLevel`) | chỉ domain | NestJS, Prisma, React, Next, axios, bất kỳ framework nào |
| **application** | Use case (1 class/1 hành động), port (interface repository, gateway, clock, unit of work), DTO input/output của use case | domain | Prisma, HTTP, request/response, UI |
| **infrastructure** | Cài đặt port: Prisma repository, Supabase gateway, exceljs exporter, HTTP client | application, domain | presentation |
| **presentation** | Backend: controller, request DTO (class-validator), guard, presenter. Frontend: page, component, hook gọi use case | application (qua DI) | Prisma/DB trực tiếp |

Kiểm tra nhanh: nếu xoá Prisma và thay bằng ORM khác mà phải sửa file trong `domain/` hay `application/` → sai kiến trúc.

## 2. SOLID áp dụng cụ thể ở NKO

- **S — Single Responsibility**: một use case làm một việc (`SearchSchoolsUseCase`, `CreateSchoolUseCase`, `ExportLeadsUseCase`). Controller chỉ map HTTP ↔ use case. Component UI chỉ hiển thị; logic lấy dữ liệu nằm ở hook/service.
- **O — Open/Closed**: mở rộng bằng cách thêm, không sửa. Ví dụ: thêm quyền v2 = thêm hằng số vào `PERMISSIONS` + seed; thêm loại xuất file = thêm class cài đặt `SpreadsheetExporter`; thêm ngôn ngữ = thêm giá trị `LOCALES` + file message.
- **L — Liskov**: mọi cài đặt của một port phải thay thế được nhau (`PrismaSchoolRepository` và `InMemorySchoolRepository` dùng trong test cho cùng kết quả với cùng input).
- **I — Interface Segregation**: port nhỏ theo nhu cầu use case (`SchoolSearchReader`, `SchoolWriter`) thay vì một `SchoolRepository` 30 method.
- **D — Dependency Inversion**: use case phụ thuộc interface + DI token, không `new PrismaClient()` hay import service cụ thể.

## 3. ACID & Unit of Work

- Mọi use case ghi **nhiều hơn một bảng** chạy trong **một transaction** — kể cả ghi audit log. Ví dụ: tạo trường = `schools` + `school_translations` + `school_programs` + `audit_logs` → một transaction; lỗi ở bất kỳ bước nào thì rollback toàn bộ.
- Backend dùng `@nestjs-cls/transactional` (adapter Prisma): use case đánh dấu `@Transactional()`; repository lấy client qua `TransactionHost` nên tự tham gia transaction — application không biết đến Prisma.
- Isolation mặc định `READ COMMITTED`; dùng ràng buộc DB (unique, FK, check) để chặn race condition thay vì kiểm tra rồi ghi. Bắt lỗi unique → domain error `SlugAlreadyExistsError` → HTTP 409.
- Thao tác có nguy cơ tranh chấp (vd đổi trạng thái lead đồng thời) dùng **optimistic locking** qua `updated_at` trong điều kiện `where` 🟡.
- Không gọi dịch vụ ngoài (Supabase Admin API, gửi revalidate) **bên trong** transaction DB; làm sau khi commit (hoặc bù trừ khi lỗi — vd tạo admin: tạo auth user → transaction profile + quyền + audit; nếu transaction lỗi thì xoá auth user vừa tạo).

## 4. DRY / KISS / YAGNI — cân bằng

- **DRY**: enum, constants, permission, route, message key, schema validate form — mỗi thứ định nghĩa một nơi. Logic dùng ≥ 2 lần → tách ra.
- **KISS**: CRUD danh mục đơn giản (khu vực, ngành) vẫn theo đủ tầng nhưng không thêm abstraction thừa (không cần domain service, event bus).
- **YAGNI**: không viết code cho tính năng v2 (tính chi phí, giá gói, cấu hình website…, xem `docs/DE_XUAT_V2.md`). Chỉ chừa "điểm mở rộng" đã liệt kê trong tài liệu (permission, locale, exporter).

## 5. Tái sử dụng (component & logic)

- **Frontend**: một design system dùng chung cho website và CMS (`src/shared/ui`). Component nghiệp vụ dùng lại giữa trang: `SchoolCard` (trang chủ + Tìm trường + Trường tương tự), `PricingCard`/`PricingGrid` (trang chủ + 2 trang gói), `LeadForm` (hero + dialog gói + chi tiết trường) — khác nhau bằng props, không copy.
- CMS: một bộ khung CRUD dùng chung (`DataTable`, `ResourceListPage`, `ResourceFormPage`, `TranslationTabs`, `PermissionGate`, `ConfirmDialog`) → mỗi màn chỉ khai báo cột, field, permission.
- **Backend**: base cho phân trang, response envelope, audit logging (`AuditLogger` port), translation fallback (`pickTranslation(locale)`), exporter Excel dùng chung cho Lead và Học viên.
- Trước khi tạo component/hàm mới: tìm cái đã có. Nếu cái có gần đúng → mở rộng bằng props/tham số (không phá chỗ đang dùng), không tạo bản sao.

## 6. Các nguyên tắc khác

- **Fail fast ở biên**: validate request ở presentation (class-validator / zod form); domain kiểm bất biến nghiệp vụ (throw domain error). Bên trong không validate lặp lại vô nghĩa.
- **Composition over inheritance**: ghép component/hook/use case; tránh kế thừa nhiều tầng.
- **Immutability**: entity thay đổi qua method có tên nghiệp vụ (`lead.markContacted()`), không gán field tuỳ tiện.
- **Lỗi có kiểu**: domain error (`SchoolNotFoundError`, `InvalidLeadTransitionError`, `PermissionDeniedError`) → filter map sang HTTP + error code. Không `throw new Error('...')` trôi nổi.
- **Không magic value**: số trang mặc định, giới hạn rate-limit, số trường nổi bật (6) … nằm trong constants.
- **Testability**: use case test bằng repository in-memory; không cần DB để test logic nghiệp vụ.

## 7. Checklist review (dùng cho mọi PR)
- [ ] Không có import vi phạm bảng §1 (domain/application không import framework/Prisma).
- [ ] Mỗi use case một trách nhiệm; controller/component mỏng.
- [ ] Ghi nhiều bảng → có transaction; có audit log cho thao tác admin.
- [ ] Không copy-paste: đã tái sử dụng component/hook/use case/constants sẵn có.
- [ ] Không magic string/number; enum & permission lấy từ constants.
- [ ] Có test cho logic domain/use case mới.
- [ ] Không thêm abstraction hay tính năng ngoài phạm vi (YAGNI).
