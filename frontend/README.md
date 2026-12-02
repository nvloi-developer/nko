# nko frontend (Next.js)

Website công khai 3 ngôn ngữ (`/`, `/ko`, `/en`) và CMS tiếng Việt (`/admin`). Trình duyệt gọi `/api/v1/*` cùng origin, Next chuyển tiếp sang backend (`API_INTERNAL_URL`).

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev cổng 3000 (cần backend chạy trước) |
| `npm run build && npm start` | Build & chạy production (backend phải đang chạy khi build) |
| `npm run typecheck` · `npm run lint` · `npm test` | Kiểm tra |
| `npm run i18n:check` | Kiểm tra 3 file ngôn ngữ đủ khoá như nhau |
| `npm run api:types` | Sinh lại kiểu API từ `../backend/openapi.json` |

## Cấu trúc

```
src/
  app/                 Route (composition root) — chỉ ghép feature, không chứa logic
    [locale]/(site)/   Website: trang chủ, tìm trường, chi tiết, so sánh, yêu thích, gói, tài khoản…
    admin/             CMS: login + (panel)/… (layout riêng, chỉ tiếng Việt, noindex)
    auth/callback      Đổi code OAuth → phiên, chuyển hướng an toàn
    api/revalidate     Backend gọi để làm mới cache sau khi sửa CMS
  features/<tên>/      domain (thuần, có test) · application (hook/provider) · infrastructure (gọi API/Supabase) · ui
    admin/shared/      Khung CMS dùng chung: phiên & quyền, bảng, bộ lọc URL, dialog xác nhận, ngăn kéo, ảnh, kéo-thả, tab ngôn ngữ
  shared/              api client, config, constants (routes, enums, limits), lib, ui (button, field, dialog, toast), styles
messages/              vi/ko/en.json (website) · admin/vi.json (CMS)
```

Luật import được ESLint kiểm tra: `domain/` và `shared/lib` không import React/Next/hạ tầng; `shared/ui` không import `features`; không ai import `app/`.

CSS: lấy nguyên từ mockup v1.3.0 (`shared/ui/styles/components.css`), phần bổ sung ở `overrides.css`.
