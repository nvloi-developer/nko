-- CreateEnum
CREATE TYPE "post_status" AS ENUM ('DRAFT', 'IN_REVIEW', 'RETURNED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "post_revision_status" AS ENUM ('DRAFT', 'IN_REVIEW', 'RETURNED', 'SCHEDULED');

-- AlterEnum
ALTER TYPE "lead_source" ADD VALUE 'BLOG_POST';

-- AlterEnum
ALTER TYPE "analytics_event_type" ADD VALUE 'POST_VIEW';

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "author_title" TEXT,
ADD COLUMN     "avatar_url" TEXT,
ADD COLUMN     "nickname" TEXT,
ADD COLUMN     "years_experience" SMALLINT;

-- AlterTable
ALTER TABLE "lead_interests" ADD COLUMN     "post_id" UUID;

-- AlterTable
ALTER TABLE "dossier_statuses" ADD COLUMN     "guide_post_id" UUID;

-- AlterTable
ALTER TABLE "analytics_events" ADD COLUMN     "post_id" UUID;

-- CreateTable
CREATE TABLE "post_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "post_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_category_translations" (
    "category_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "post_category_translations_pkey" PRIMARY KEY ("category_id","locale")
);

-- CreateTable
CREATE TABLE "posts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "category_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "status" "post_status" NOT NULL DEFAULT 'DRAFT',
    "cover_url" TEXT,
    "is_pinned" BOOLEAN NOT NULL DEFAULT false,
    "pinned_at" TIMESTAMPTZ(6),
    "review_note" TEXT,
    "submitted_at" TIMESTAMPTZ(6),
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "scheduled_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "content_updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_translations" (
    "post_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "quick_answers" TEXT[],
    "body" JSONB NOT NULL,
    "reading_minutes" SMALLINT NOT NULL DEFAULT 1,

    CONSTRAINT "post_translations_pkey" PRIMARY KEY ("post_id","locale")
);

-- CreateTable
CREATE TABLE "post_stages" (
    "post_id" UUID NOT NULL,
    "stage" SMALLINT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "post_stages_pkey" PRIMARY KEY ("post_id","stage")
);

-- CreateTable
CREATE TABLE "post_schools" (
    "post_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "post_schools_pkey" PRIMARY KEY ("post_id","school_id")
);

-- CreateTable
CREATE TABLE "post_revisions" (
    "post_id" UUID NOT NULL,
    "status" "post_revision_status" NOT NULL DEFAULT 'DRAFT',
    "data" JSONB NOT NULL,
    "editor_id" UUID,
    "review_note" TEXT,
    "submitted_at" TIMESTAMPTZ(6),
    "scheduled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "post_revisions_pkey" PRIMARY KEY ("post_id")
);

-- CreateTable
CREATE TABLE "post_feedback" (
    "id" BIGSERIAL NOT NULL,
    "post_id" UUID NOT NULL,
    "helpful" BOOLEAN NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_posts" (
    "user_id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_posts_pkey" PRIMARY KEY ("user_id","post_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "post_categories_code_key" ON "post_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "posts_slug_key" ON "posts"("slug");

-- CreateIndex
CREATE INDEX "posts_status_published_at_idx" ON "posts"("status", "published_at" DESC);

-- CreateIndex
CREATE INDEX "posts_author_id_status_idx" ON "posts"("author_id", "status");

-- CreateIndex
CREATE INDEX "posts_status_scheduled_at_idx" ON "posts"("status", "scheduled_at");

-- CreateIndex
CREATE INDEX "post_stages_stage_idx" ON "post_stages"("stage");

-- CreateIndex
CREATE INDEX "post_schools_school_id_idx" ON "post_schools"("school_id");

-- CreateIndex
CREATE INDEX "post_revisions_status_scheduled_at_idx" ON "post_revisions"("status", "scheduled_at");

-- CreateIndex
CREATE INDEX "post_feedback_post_id_created_at_idx" ON "post_feedback"("post_id", "created_at");

-- CreateIndex
CREATE INDEX "saved_posts_user_id_created_at_idx" ON "saved_posts"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "lead_interests_post_id_idx" ON "lead_interests"("post_id");

-- CreateIndex
CREATE INDEX "analytics_events_post_id_created_at_idx" ON "analytics_events"("post_id", "created_at");

-- AddForeignKey
ALTER TABLE "lead_interests" ADD CONSTRAINT "lead_interests_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_statuses" ADD CONSTRAINT "dossier_statuses_guide_post_id_fkey" FOREIGN KEY ("guide_post_id") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_category_translations" ADD CONSTRAINT "post_category_translations_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "post_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "post_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_translations" ADD CONSTRAINT "post_translations_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_stages" ADD CONSTRAINT "post_stages_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_schools" ADD CONSTRAINT "post_schools_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_schools" ADD CONSTRAINT "post_schools_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_editor_id_fkey" FOREIGN KEY ("editor_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_feedback" ADD CONSTRAINT "post_feedback_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_posts" ADD CONSTRAINT "saved_posts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_posts" ADD CONSTRAINT "saved_posts_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- At most one primary stage per post.
CREATE UNIQUE INDEX "post_stages_one_primary" ON "post_stages" ("post_id") WHERE "is_primary";

-- RLS on the new tables too (no policies: only the backend role reads or writes).
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['post_categories','post_category_translations','posts','post_translations','post_stages','post_schools',
                           'post_revisions','post_feedback','saved_posts'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
