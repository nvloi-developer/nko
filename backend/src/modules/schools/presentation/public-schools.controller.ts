import { Controller, Get, Param, Query } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { Locale, LevelFilter, ProgramType, SchoolSort, SchoolTopTier, TOPIK_LEVELS, TUITION_RANGES, enumValues } from '../../../shared/domain/constants/enums';
import { ValidationError } from '../../../shared/domain/domain-error';
import { Public } from '../../../shared/presentation/decorators/auth.decorators';
import { RequestLocale } from '../../../shared/presentation/decorators/locale.decorator';
import { ok, page } from '../../../shared/presentation/response';
import { pickTranslation } from '../../../shared/domain/translation';
import { ListCatalogItemsUseCase } from '../../catalog/application/use-cases/catalog.use-cases';
import {
  CompareSchoolsUseCase, GetFeaturedSchoolsUseCase, GetSchoolCardsUseCase, GetSchoolDetailUseCase, SearchSchoolsUseCase,
} from '../application/use-cases/public-schools.use-cases';
import { SearchSchoolsRequest } from './dto/search-schools.request';
import { presentSchoolDetail, sortIntakes } from './school.presenter';

const MAX_CARD_IDS = 100;

@ApiTags('public/schools')
@Public()
@Controller('public')
export class PublicSchoolsController {
  constructor(
    private readonly search: SearchSchoolsUseCase,
    private readonly featured: GetFeaturedSchoolsUseCase,
    private readonly detail: GetSchoolDetailUseCase,
    private readonly compare: CompareSchoolsUseCase,
    private readonly cards: GetSchoolCardsUseCase,
    private readonly catalog: ListCatalogItemsUseCase,
  ) {}

  @Get('schools/featured')
  @ApiQuery({ name: 'limit', required: false })
  async getFeatured(@RequestLocale() locale: Locale, @Query('limit') limit?: string) {
    return ok(await this.featured.execute(locale, limit ? Number(limit) || undefined : undefined));
  }

  @Get('schools/compare')
  @ApiQuery({ name: 'slugs', required: true, description: 'Comma-separated slugs (2–3)' })
  async getCompare(@RequestLocale() locale: Locale, @Query('slugs') slugs = '') {
    const cols = await this.compare.execute(slugs.split(','), locale);
    return ok(cols.map((c) => ({ ...c, intakes: sortIntakes(c.intakes) })));
  }

  /** Cards for ids kept in the browser (guest favorites, compare tray). Order follows `ids`; unpublished ids are dropped. */
  @Get('schools/cards')
  @ApiQuery({ name: 'ids', required: true, description: 'Comma-separated school ids (max 100)' })
  async getCards(@RequestLocale() locale: Locale, @Query('ids') ids = '') {
    const list = [...new Set(ids.split(',').map((s) => s.trim()).filter(Boolean))];
    if (list.length > MAX_CARD_IDS || list.some((id) => !isUUID(id))) throw new ValidationError('ids must be up to 100 UUIDs');
    const found = await this.cards.execute(list, locale);
    return ok(list.map((id) => found.find((c) => c.id === id)).filter((c) => !!c));
  }

  @Get('schools')
  async getSchools(@RequestLocale() locale: Locale, @Query() q: SearchSchoolsRequest) {
    return page(await this.search.execute({ ...q, locale }), (c) => c);
  }

  @Get('schools/:slug')
  async getDetail(@RequestLocale() locale: Locale, @Param('slug') slug: string) {
    return ok(presentSchoolDetail(await this.detail.execute(slug, locale)));
  }

  /** Options for the 7 filter groups (MASTER_PROMPT §2.5). */
  @Get('school-filters')
  async getFilters(@RequestLocale() locale: Locale) {
    const [regions, majors] = await Promise.all([this.catalog.execute('region', false), this.catalog.execute('major', false)]);
    const named = (items: typeof regions) =>
      items.map((i) => ({ id: i.id, key: i.key, name: pickTranslation(i.translations, locale)?.name ?? i.key }));
    return ok({
      regions: named(regions),
      programTypes: enumValues(ProgramType),
      topTiers: enumValues(SchoolTopTier),
      levels: enumValues(LevelFilter),
      majors: named(majors),
      tuitionRanges: Object.keys(TUITION_RANGES),
      topikLevels: [...TOPIK_LEVELS],
      sorts: enumValues(SchoolSort),
    });
  }
}
