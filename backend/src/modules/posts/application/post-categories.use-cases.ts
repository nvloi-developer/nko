import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction, Locale } from '../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../shared/domain/constants/cache-tags';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { assertHasDefaultTranslation } from '../../../shared/domain/translation';
import { assertSuperAdmin } from '../../../shared/domain/assignment-scope';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../shared/application/ports/content-revalidator.port';

export const POST_CATEGORY_REPOSITORY = Symbol('POST_CATEGORY_REPOSITORY');

export interface PostCategoryProps {
  code: string;
  sortOrder: number;
  translations: { locale: Locale; name: string }[];
}
export interface PostCategoryRecord extends PostCategoryProps {
  id: string;
  postCount: number;
}

export interface PostCategoryRepository {
  list(): Promise<PostCategoryRecord[]>;
  findById(id: string): Promise<PostCategoryRecord | null>;
  create(p: PostCategoryProps): Promise<string>;
  update(id: string, p: PostCategoryProps): Promise<void>;
  remove(id: string): Promise<void>;
  stageCounts(): Promise<{ stage: number; count: number }[]>;
  generalCount(): Promise<number>;
}

export function validateCategory(p: PostCategoryProps): PostCategoryProps {
  const code = p.code.trim().toLowerCase();
  const errors: string[] = [];
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(code)) errors.push('code must be lower_snake (2–31 chars)');
  if (!assertHasDefaultTranslation(p.translations, 'name')) errors.push('Vietnamese name is required');
  if (p.translations.some((t) => t.name.trim().length > 60)) errors.push('name too long');
  if (errors.length) throw new ValidationError('Invalid category', errors);
  return { code, sortOrder: p.sortOrder, translations: p.translations.filter((t) => t.name.trim()).map((t) => ({ locale: t.locale, name: t.name.trim() })) };
}

/** "Loại bài" — super_admin only. Stages are hard-coded; this screen only shows their counts. */
@Injectable()
export class PostCategoriesUseCase {
  constructor(
    @Inject(POST_CATEGORY_REPOSITORY) private readonly repo: PostCategoryRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  /** Read by every CMS user that can open posts (category select). */
  list(): Promise<PostCategoryRecord[]> {
    return this.repo.list();
  }

  async overview(actor: Actor) {
    assertSuperAdmin(actor);
    const [categories, stages, general] = await Promise.all([this.repo.list(), this.repo.stageCounts(), this.repo.generalCount()]);
    return { categories, stages, general };
  }

  async create(input: PostCategoryProps, actor: Actor): Promise<string> {
    assertSuperAdmin(actor);
    const id = await this.persistCreate(validateCategory(input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.posts]);
    return id;
  }

  async update(id: string, input: PostCategoryProps, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    await this.persistUpdate(id, validateCategory(input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.posts]);
  }

  async remove(id: string, actor: Actor): Promise<void> {
    assertSuperAdmin(actor);
    await this.persistRemove(id, actor);
    await this.revalidator.revalidate([CACHE_TAGS.posts]);
  }

  @Transactional()
  private async persistCreate(p: PostCategoryProps, actor: Actor): Promise<string> {
    const id = await this.repo.create(p);
    await this.audit.record({ actor, action: AuditAction.CREATE, resource: 'post_category', resourceId: id, summary: `Tạo loại bài ${p.code}`, after: { ...p } });
    return id;
  }

  @Transactional()
  private async persistUpdate(id: string, p: PostCategoryProps, actor: Actor): Promise<void> {
    const before = await this.repo.findById(id);
    if (!before) throw new NotFoundError('post_category', id);
    await this.repo.update(id, p);
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'post_category', resourceId: id, summary: `Sửa loại bài ${p.code}`, before: { code: before.code, translations: before.translations }, after: { ...p } });
  }

  @Transactional()
  private async persistRemove(id: string, actor: Actor): Promise<void> {
    const before = await this.repo.findById(id);
    if (!before) throw new NotFoundError('post_category', id);
    if (before.postCount > 0) throw new ConflictError('POST_CATEGORY_IN_USE', 'Move the posts to another category first');
    await this.repo.remove(id);
    await this.audit.record({ actor, action: AuditAction.DELETE, resource: 'post_category', resourceId: id, summary: `Xoá loại bài ${before.code}` });
  }
}
