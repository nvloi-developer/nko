import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction } from '../../../shared/domain/constants/enums';
import { CACHE_TAGS } from '../../../shared/domain/constants/cache-tags';
import { ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { CONTENT_REVALIDATOR, ContentRevalidator } from '../../../shared/application/ports/content-revalidator.port';

export const AUTHOR_PROFILE_STORE = Symbol('AUTHOR_PROFILE_STORE');

export interface AuthorProfile {
  fullName: string;
  nickname: string | null;
  authorTitle: string | null;
  yearsExperience: number | null;
  avatarUrl: string | null;
}

export interface AuthorProfileStore {
  get(userId: string): Promise<AuthorProfile | null>;
  update(userId: string, p: Omit<AuthorProfile, 'fullName'>): Promise<void>;
}

export function validateAuthorProfile(p: Omit<AuthorProfile, 'fullName'>): Omit<AuthorProfile, 'fullName'> {
  const nickname = p.nickname?.trim() || null;
  const authorTitle = p.authorTitle?.trim() || null;
  const errors: string[] = [];
  if (nickname && nickname.length > 40) errors.push('nickname too long');
  if (authorTitle && authorTitle.length > 80) errors.push('title too long');
  if (p.yearsExperience !== null && (p.yearsExperience < 0 || p.yearsExperience > 60 || !Number.isInteger(p.yearsExperience))) errors.push('invalid years');
  if (p.avatarUrl && !/^https:\/\//.test(p.avatarUrl)) errors.push('avatar must use https');
  if (errors.length) throw new ValidationError('Invalid author profile', errors);
  return { nickname, authorTitle, yearsExperience: p.yearsExperience, avatarUrl: p.avatarUrl || null };
}

/** "Hồ sơ tác giả của tôi": every admin edits their own byline (Cẩm nang). */
@Injectable()
export class AuthorProfileUseCase {
  constructor(
    @Inject(AUTHOR_PROFILE_STORE) private readonly store: AuthorProfileStore,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(CONTENT_REVALIDATOR) private readonly revalidator: ContentRevalidator,
  ) {}

  async get(actor: Actor): Promise<AuthorProfile> {
    const p = await this.store.get(actor.id);
    if (!p) throw new ValidationError('Profile not found');
    return p;
  }

  async update(input: Omit<AuthorProfile, 'fullName'>, actor: Actor): Promise<void> {
    await this.persist(validateAuthorProfile(input), actor);
    await this.revalidator.revalidate([CACHE_TAGS.posts]);
  }

  @Transactional()
  private async persist(p: Omit<AuthorProfile, 'fullName'>, actor: Actor): Promise<void> {
    const before = await this.store.get(actor.id);
    await this.store.update(actor.id, p);
    await this.audit.record({ actor, action: AuditAction.UPDATE, resource: 'author_profile', resourceId: actor.id, summary: 'Sửa hồ sơ tác giả', before: before ? { ...before } : null, after: { ...p } });
  }
}
