import { Module } from '@nestjs/common';
import { AdminPostsUseCase } from './application/admin-posts.use-cases';
import { AUTHOR_PROFILE_STORE, AuthorProfileUseCase } from './application/author-profile.use-case';
import { POST_CATEGORY_REPOSITORY, PostCategoriesUseCase } from './application/post-categories.use-cases';
import { POST_QUERY, POST_REPOSITORY } from './application/post.ports';
import { PublicPostsUseCase } from './application/public-posts.use-cases';
import { PrismaAuthorProfileStore, PrismaPostCategoryRepository } from './infrastructure/prisma-post-category.repository';
import { PrismaPostQuery } from './infrastructure/prisma-post.query';
import { PrismaPostRepository } from './infrastructure/prisma-post.repository';
import { ScheduledPostsWorker } from './infrastructure/scheduled-posts.worker';
import {
  AdminPostsController, AuthorProfileController, MySavedPostsController, PostCategoriesController, PublicPostsController,
} from './presentation/posts.controllers';

/** Cẩm nang (blog): posts, 4 post types, 6 hard-coded journey stages, review workflow, author bylines. */
@Module({
  controllers: [PublicPostsController, MySavedPostsController, AdminPostsController, PostCategoriesController, AuthorProfileController],
  providers: [
    { provide: POST_REPOSITORY, useClass: PrismaPostRepository },
    { provide: POST_QUERY, useClass: PrismaPostQuery },
    { provide: POST_CATEGORY_REPOSITORY, useClass: PrismaPostCategoryRepository },
    { provide: AUTHOR_PROFILE_STORE, useClass: PrismaAuthorProfileStore },
    AdminPostsUseCase, PublicPostsUseCase, PostCategoriesUseCase, AuthorProfileUseCase, ScheduledPostsWorker,
  ],
})
export class PostsModule {}
