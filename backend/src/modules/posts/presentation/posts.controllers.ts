import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { isUUID } from 'class-validator';
import { Actor } from '../../../shared/domain/actor';
import { Locale } from '../../../shared/domain/constants/enums';
import { RATE_LIMITS } from '../../../shared/domain/constants/limits';
import { PERMISSIONS } from '../../../shared/domain/constants/permissions';
import { ValidationError } from '../../../shared/domain/domain-error';
import { AdminAuthenticated, CurrentActor, Public, RequirePermission, SuperAdminOnly } from '../../../shared/presentation/decorators/auth.decorators';
import { RequestLocale } from '../../../shared/presentation/decorators/locale.decorator';
import { ok, page } from '../../../shared/presentation/response';
import { AdminPostsUseCase } from '../application/admin-posts.use-cases';
import { AuthorProfileUseCase } from '../application/author-profile.use-case';
import { PostCategoriesUseCase } from '../application/post-categories.use-cases';
import { POST_PUBLIC_LIMITS, PublicPostsUseCase } from '../application/public-posts.use-cases';
import {
  AdminPostListRequest, AuthorProfileRequest, PinPostRequest, PostCategoryRequest, PostDetailRequest, PostFeedbackRequest, PostOptionsRequest,
  PublicPostListRequest, ReturnPostRequest, SavePostRequest, SchedulePostRequest,
} from './posts.requests';

const parseIds = (ids: string, max: number): string[] => {
  const list = [...new Set(ids.split(',').map((s) => s.trim()).filter(Boolean))];
  if (list.length > max || list.some((id) => !isUUID(id))) throw new ValidationError(`ids must be up to ${max} UUIDs`);
  return list;
};

/* ---------------- website ---------------- */

@ApiTags('public/posts')
@Controller('public')
export class PublicPostsController {
  constructor(private readonly uc: PublicPostsUseCase) {}

  @Get('posts') @Public()
  async list(@Query() q: PublicPostListRequest, @RequestLocale() locale: Locale) {
    return ok(await this.uc.listPage({ locale, stage: q.stage, category: q.category, q: q.q, page: q.page, pageSize: q.pageSize }));
  }

  @Get('posts/suggest') @Public()
  @ApiQuery({ name: 'q', required: true })
  async suggest(@RequestLocale() locale: Locale, @Query('q') q = '') {
    return ok(await this.uc.suggest(locale, q));
  }

  /** Homepage "Hành trình du học Hàn, từng chặng một". */
  @Get('posts/journey') @Public()
  async journey(@RequestLocale() locale: Locale) {
    return ok(await this.uc.journey(locale));
  }

  /** Cards for ids kept in the browser (guest "Đã lưu"). Order follows `ids`. */
  @Get('posts/cards') @Public()
  @ApiQuery({ name: 'ids', required: true, description: 'Comma-separated post ids' })
  async cards(@RequestLocale() locale: Locale, @Query('ids') ids = '') {
    const list = parseIds(ids, POST_PUBLIC_LIMITS.cardIds);
    const found = await this.uc.cards(list, locale);
    return ok(list.map((id) => found.find((c) => c.id === id)).filter((c) => !!c));
  }

  @Get('posts/:slug') @Public()
  async detail(@Param('slug') slug: string, @Query() q: PostDetailRequest, @RequestLocale() locale: Locale) {
    return ok(await this.uc.detail(slug, locale, q.from));
  }

  @Post('posts/:id/feedback') @Public() @HttpCode(204)
  @Throttle({ default: { ttl: RATE_LIMITS.POST_FEEDBACK.ttlMs, limit: RATE_LIMITS.POST_FEEDBACK.limit } })
  async feedback(@Param('id', ParseUUIDPipe) id: string, @Body() b: PostFeedbackRequest) {
    await this.uc.feedback(id, b.helpful, b.reason);
  }

  /** School detail → "Bài viết liên quan". */
  @Get('schools/:id/posts') @Public()
  async forSchool(@Param('id', ParseUUIDPipe) id: string, @RequestLocale() locale: Locale) {
    return ok(await this.uc.forSchool(id, locale));
  }
}

/** Logged-in website user: saved posts ("Đã lưu"). */
@ApiTags('public/me')
@ApiBearerAuth()
@Controller('public/me/saved-posts')
export class MySavedPostsController {
  constructor(private readonly uc: PublicPostsUseCase) {}

  @Get('ids') async ids(@CurrentActor() a: Actor) { return ok(await this.uc.savedIds(a.id)); }

  @Get() async list(@CurrentActor() a: Actor, @RequestLocale() locale: Locale) {
    const ids = await this.uc.savedIds(a.id);
    const found = await this.uc.cards(ids, locale);
    return ok(ids.map((id) => found.find((c) => c.id === id)).filter((c) => !!c));
  }

  @Put(':postId') @HttpCode(204)
  async add(@CurrentActor() a: Actor, @Param('postId', ParseUUIDPipe) id: string) { await this.uc.save(a.id, id); }

  @Delete(':postId') @HttpCode(204)
  async remove(@CurrentActor() a: Actor, @Param('postId', ParseUUIDPipe) id: string) { await this.uc.unsave(a.id, id); }
}

/* ---------------- CMS ---------------- */

@ApiTags('admin/posts')
@Controller('admin/posts')
export class AdminPostsController {
  constructor(private readonly uc: AdminPostsUseCase) {}

  @Get() @RequirePermission(PERMISSIONS.POST_READ)
  async list(@Query() q: AdminPostListRequest, @CurrentActor() a: Actor) {
    const r = await this.uc.list(q.toFilter(), a);
    return { ...page(r, (p) => p), counts: r.counts, kpis: r.kpis };
  }

  /** Small picker (dossier status guide post, links inside the editor). */
  @Get('options') @RequirePermission(PERMISSIONS.POST_READ)
  async options(@Query() q: PostOptionsRequest) {
    return ok(await this.uc.options(q.q));
  }

  @Get(':id') @RequirePermission(PERMISSIONS.POST_READ)
  async get(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    return ok(await this.uc.get(id, a));
  }

  @Post() @RequirePermission(PERMISSIONS.POST_CREATE)
  async create(@Body() b: SavePostRequest, @CurrentActor() a: Actor) {
    return ok({ id: await this.uc.create(b.toCommand(), a) });
  }

  @Put(':id') @RequirePermission(PERMISSIONS.POST_UPDATE)
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: SavePostRequest, @CurrentActor() a: Actor) {
    await this.uc.update(id, b.toCommand(), a);
    return ok({ id });
  }

  @Delete(':id') @RequirePermission(PERMISSIONS.POST_DELETE) @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    await this.uc.remove(id, a);
  }

  @Delete(':id/revision') @RequirePermission(PERMISSIONS.POST_UPDATE) @HttpCode(204)
  async discardRevision(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    await this.uc.discardRevision(id, a);
  }

  /* super_admin review & lifecycle */

  @Post(':id/approve') @SuperAdminOnly()
  async approve(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    await this.uc.approve(id, a);
    return ok({ id });
  }

  @Post(':id/schedule') @SuperAdminOnly()
  async schedule(@Param('id', ParseUUIDPipe) id: string, @Body() b: SchedulePostRequest, @CurrentActor() a: Actor) {
    await this.uc.schedule(id, new Date(b.at), a);
    return ok({ id });
  }

  @Post(':id/unschedule') @SuperAdminOnly()
  async unschedule(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    await this.uc.unschedule(id, a);
    return ok({ id });
  }

  @Post(':id/return') @SuperAdminOnly()
  async returnToAuthor(@Param('id', ParseUUIDPipe) id: string, @Body() b: ReturnPostRequest, @CurrentActor() a: Actor) {
    await this.uc.returnToAuthor(id, b.note, a);
    return ok({ id });
  }

  @Post(':id/archive') @SuperAdminOnly()
  async archive(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    await this.uc.archive(id, a);
    return ok({ id });
  }

  @Post(':id/restore') @SuperAdminOnly()
  async restore(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) {
    await this.uc.restore(id, a);
    return ok({ id });
  }

  @Patch(':id/pin') @SuperAdminOnly()
  async pin(@Param('id', ParseUUIDPipe) id: string, @Body() b: PinPostRequest, @CurrentActor() a: Actor) {
    await this.uc.pin(id, b.pinned, a);
    return ok({ id });
  }
}

@ApiTags('admin/post-categories')
@Controller('admin/post-categories')
export class PostCategoriesController {
  constructor(private readonly uc: PostCategoriesUseCase) {}

  @Get() @RequirePermission(PERMISSIONS.POST_READ)
  async list() { return ok(await this.uc.list()); }

  /** "Loại bài & chặng" screen. */
  @Get('overview') @SuperAdminOnly()
  async overview(@CurrentActor() a: Actor) { return ok(await this.uc.overview(a)); }

  @Post() @SuperAdminOnly()
  async create(@Body() b: PostCategoryRequest, @CurrentActor() a: Actor) { return ok({ id: await this.uc.create(b, a) }); }

  @Put(':id') @SuperAdminOnly()
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() b: PostCategoryRequest, @CurrentActor() a: Actor) {
    await this.uc.update(id, b, a);
    return ok({ id });
  }

  @Delete(':id') @SuperAdminOnly() @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentActor() a: Actor) { await this.uc.remove(id, a); }
}

/** "Hồ sơ tác giả của tôi" — every admin. */
@ApiTags('admin/author-profile')
@Controller('admin/author-profile')
export class AuthorProfileController {
  constructor(private readonly uc: AuthorProfileUseCase) {}

  @Get() @AdminAuthenticated()
  async get(@CurrentActor() a: Actor) { return ok(await this.uc.get(a)); }

  @Patch() @AdminAuthenticated()
  async update(@Body() b: AuthorProfileRequest, @CurrentActor() a: Actor) {
    await this.uc.update({ nickname: b.nickname, authorTitle: b.authorTitle, yearsExperience: b.yearsExperience, avatarUrl: b.avatarUrl }, a);
    return ok(await this.uc.get(a));
  }
}
