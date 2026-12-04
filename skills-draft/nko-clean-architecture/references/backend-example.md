# Ví dụ backend — module `schools` (NestJS + Prisma, Clean Architecture)

## Cấu trúc
```
backend/src/modules/schools/
├─ domain/
│  ├─ school.entity.ts              # School aggregate (+ programs, translations)
│  ├─ school-program.entity.ts
│  ├─ value-objects/tuition.vo.ts   # amount + period → annualKrw()
│  ├─ value-objects/topik-level.vo.ts
│  └─ school.errors.ts              # SchoolNotFoundError, SlugAlreadyExistsError
├─ application/
│  ├─ ports/
│  │  ├─ school-search.reader.ts    # interface + token SCHOOL_SEARCH_READER
│  │  └─ school.writer.ts
│  ├─ dto/search-schools.query.ts   # input thuần TS (không decorator)
│  ├─ dto/school-card.result.ts
│  └─ use-cases/
│     ├─ search-schools.use-case.ts
│     ├─ get-featured-schools.use-case.ts
│     ├─ get-school-detail.use-case.ts
│     ├─ create-school.use-case.ts
│     ├─ update-school.use-case.ts
│     └─ delete-school.use-case.ts
├─ infrastructure/
│  ├─ prisma-school-search.reader.ts
│  ├─ prisma-school.writer.ts
│  └─ school.prisma-mapper.ts       # row ↔ entity
├─ presentation/
│  ├─ public-schools.controller.ts  # /api/v1/public/schools
│  ├─ admin-schools.controller.ts   # /api/v1/admin/schools
│  ├─ dto/search-schools.request.ts # class-validator + swagger
│  └─ school.presenter.ts           # entity/result → JSON response
└─ schools.module.ts                # wiring DI: token → cài đặt
```

## Port (application)
```ts
export const SCHOOL_SEARCH_READER = Symbol('SCHOOL_SEARCH_READER');

export interface SchoolSearchReader {
  search(query: SearchSchoolsQuery): Promise<Paginated<SchoolCardResult>>;
  findFeatured(limit: number, locale: Locale): Promise<SchoolCardResult[]>;
}
```

## Use case ghi nhiều bảng (ACID + audit)
```ts
@Injectable()
export class CreateSchoolUseCase {
  constructor(
    @Inject(SCHOOL_WRITER) private readonly schools: SchoolWriter,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  async execute(input: CreateSchoolInput, actor: Actor): Promise<SchoolId> {
    const id = await this.persist(input, actor);          // transaction
    await this.revalidator.revalidate([CACHE_TAGS.schools]); // sau commit, lỗi không rollback dữ liệu
    return id;
  }

  @Transactional()
  private async persist(input: CreateSchoolInput, actor: Actor): Promise<SchoolId> {
    const school = School.create(input);                   // domain kiểm bất biến
    await this.schools.save(school);                       // schools + translations + programs
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'school',
      resourceId: school.id, after: school.toAuditSnapshot() });
    return school.id;
  }
}
```

## Controller mỏng + permission
```ts
@ApiTags('admin/schools')
@Controller('admin/schools')
export class AdminSchoolsController {
  constructor(private readonly createSchool: CreateSchoolUseCase) {}

  @Post()
  @RequirePermission(PERMISSIONS.SCHOOL_CREATE)
  async create(@Body() body: CreateSchoolRequest, @CurrentActor() actor: Actor) {
    const id = await this.createSchool.execute(body.toInput(), actor);
    return { data: { id } };
  }
}
```

## Test use case không cần DB
```ts
const writer = new InMemorySchoolWriter();
const audit = new InMemoryAuditLogger();
const useCase = new CreateSchoolUseCase(writer, audit, new NoopRevalidator());
await useCase.execute(validInput, superAdmin);
expect(writer.items).toHaveLength(1);
expect(audit.entries[0].action).toBe(AuditAction.CREATE);
```
