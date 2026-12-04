# Ví dụ frontend — feature `schools` (Next.js, Clean Architecture)

## Cấu trúc
```
frontend/src/features/schools/
├─ domain/
│  ├─ school.types.ts            # type thuần, từ OpenAPI types (map lại tên thân thiện)
│  └─ school-filters.ts          # SchoolFilters + parse/serialize URL (thuần, test được)
├─ application/
│  ├─ school.repository.ts       # interface SchoolRepository
│  ├─ use-search-schools.ts      # hook client (TanStack Query) gọi repository
│  └─ get-school-detail.ts       # hàm server gọi repository (Server Component)
├─ infrastructure/
│  └─ http-school.repository.ts  # cài đặt bằng apiClient (fetch + cache tags)
└─ ui/
   ├─ school-card.tsx            # presentational, nhận props đã chuẩn hoá
   ├─ school-finder.tsx          # container: searchbar + filter panel + results
   ├─ school-filter-panel.tsx
   ├─ active-filter-chips.tsx
   └─ school-detail/*.tsx        # từng khối của trang chi tiết
```

## Quy tắc
- `ui/` không gọi `fetch` trực tiếp; dùng hook/hàm ở `application/`.
- `application/` không biết URL API; chỉ biết `SchoolRepository`.
- `infrastructure/` là nơi duy nhất biết endpoint (`API_ROUTES.public.schools`) và cache tag.
- `domain/school-filters.ts` là logic thuần (parse query string → filters, filters → query) — có unit test, dùng chung cho trang và cho hook.
- Page (`app/[locale]/(site)/truong-nganh/page.tsx`) chỉ ghép: đọc searchParams → gọi application → render `ui/`.

## Component tái sử dụng bằng props
```tsx
// Dùng ở trang chủ, Tìm trường, Trường tương tự
<SchoolCard school={school} locale={locale} variant="default" />
<SchoolCard school={school} locale={locale} variant="compact" />

// LeadForm dùng ở hero, dialog gói, chi tiết trường
<LeadForm source={LEAD_SOURCES.HOME_HERO} />
<LeadForm source={LEAD_SOURCES.SERVICE_PACKAGE} defaultTrack={track} defaultPackageId={pkg.id} />
<LeadForm source={LEAD_SOURCES.SCHOOL_DETAIL} schoolId={school.id} />
```

## CMS: một khung CRUD cho mọi màn
```tsx
<ResourceListPage
  resource="school"
  permission={PERMISSIONS.SCHOOL_READ}
  columns={schoolColumns}
  filters={schoolFilters}
  repository={adminSchoolRepository}
  actions={{ create: PERMISSIONS.SCHOOL_CREATE, delete: PERMISSIONS.SCHOOL_DELETE }}
/>
```
