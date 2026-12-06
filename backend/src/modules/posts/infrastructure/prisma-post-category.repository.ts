import { Injectable } from '@nestjs/common';
import { InjectTransactionHost } from '@nestjs-cls/transactional';
import { Locale } from '../../../shared/domain/constants/enums';
import { mapPrismaError, PrismaTxHost } from '../../../shared/infrastructure/prisma/transaction';
import { PostCategoryProps, PostCategoryRecord, PostCategoryRepository } from '../application/post-categories.use-cases';
import { AuthorProfile, AuthorProfileStore } from '../application/author-profile.use-case';

@Injectable()
export class PrismaPostCategoryRepository implements PostCategoryRepository {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}
  private get tx() {
    return this.txHost.tx;
  }

  async list(): Promise<PostCategoryRecord[]> {
    const rows = await this.tx.postCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
      include: { translations: true, _count: { select: { posts: { where: { deletedAt: null } } } } },
    });
    return rows.map((r) => ({
      id: r.id, code: r.code, sortOrder: r.sortOrder, postCount: r._count.posts,
      translations: r.translations.map((t) => ({ locale: t.locale as Locale, name: t.name })),
    }));
  }

  async findById(id: string): Promise<PostCategoryRecord | null> {
    return (await this.list()).find((c) => c.id === id) ?? null;
  }

  async create(p: PostCategoryProps): Promise<string> {
    try {
      const r = await this.tx.postCategory.create({ data: { code: p.code, sortOrder: p.sortOrder, translations: { create: p.translations } }, select: { id: true } });
      return r.id;
    } catch (e) {
      mapPrismaError(e, 'POST_CATEGORY_CODE_EXISTS', 'post_category');
    }
  }

  async update(id: string, p: PostCategoryProps): Promise<void> {
    try {
      await this.tx.postCategory.update({ where: { id }, data: { code: p.code, sortOrder: p.sortOrder } });
    } catch (e) {
      mapPrismaError(e, 'POST_CATEGORY_CODE_EXISTS', 'post_category');
    }
    await this.tx.postCategoryTranslation.deleteMany({ where: { categoryId: id } });
    await this.tx.postCategoryTranslation.createMany({ data: p.translations.map((t) => ({ ...t, categoryId: id })) });
  }

  async remove(id: string): Promise<void> {
    await this.tx.postCategory.delete({ where: { id } });
  }

  async stageCounts(): Promise<{ stage: number; count: number }[]> {
    const rows = await this.tx.postStage.groupBy({ by: ['stage'], where: { post: { deletedAt: null } }, _count: { _all: true } });
    return rows.map((r) => ({ stage: r.stage, count: r._count._all }));
  }

  async generalCount(): Promise<number> {
    return this.tx.post.count({ where: { deletedAt: null, stages: { none: {} } } });
  }
}

@Injectable()
export class PrismaAuthorProfileStore implements AuthorProfileStore {
  constructor(@InjectTransactionHost() private readonly txHost: PrismaTxHost) {}

  async get(userId: string): Promise<AuthorProfile | null> {
    return this.txHost.tx.profile.findUnique({
      where: { id: userId },
      select: { fullName: true, nickname: true, authorTitle: true, yearsExperience: true, avatarUrl: true },
    });
  }

  async update(userId: string, p: Omit<AuthorProfile, 'fullName'>): Promise<void> {
    await this.txHost.tx.profile.update({ where: { id: userId }, data: p });
  }
}
