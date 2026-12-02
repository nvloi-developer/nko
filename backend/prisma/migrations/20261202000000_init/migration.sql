-- Extensions used by school search (trigram) and uuid defaults.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "locale" AS ENUM ('vi', 'ko', 'en');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('student', 'admin', 'super_admin');

-- CreateEnum
CREATE TYPE "track" AS ENUM ('STUDY_FROM_VN', 'MAJOR_IN_KR');

-- CreateEnum
CREATE TYPE "study_level" AS ENUM ('LANGUAGE', 'COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR');

-- CreateEnum
CREATE TYPE "program_type" AS ENUM ('LANGUAGE', 'MAJOR');

-- CreateEnum
CREATE TYPE "school_top_tier" AS ENUM ('TOP1', 'TOP2', 'TOP3');

-- CreateEnum
CREATE TYPE "school_ownership" AS ENUM ('NATIONAL', 'PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "content_status" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "tuition_period" AS ENUM ('PER_TERM', 'PER_SEMESTER', 'PER_YEAR');

-- CreateEnum
CREATE TYPE "intake_month" AS ENUM ('MARCH', 'JUNE', 'SEPTEMBER', 'DECEMBER');

-- CreateEnum
CREATE TYPE "instruction_language" AS ENUM ('KOREAN', 'ENGLISH', 'KOREAN_ENGLISH');

-- CreateEnum
CREATE TYPE "visa_type" AS ENUM ('D4', 'D2');

-- CreateEnum
CREATE TYPE "lead_status" AS ENUM ('NEW', 'CONTACTED', 'CONVERTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "lead_source" AS ENUM ('HOME_HERO', 'SERVICE_PACKAGE', 'SCHOOL_DETAIL', 'SCHOOL_COMPARE');

-- CreateEnum
CREATE TYPE "audit_action" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'RESTORE', 'STATUS_CHANGE', 'EXPORT', 'PERMISSION_CHANGE', 'LOGIN');

-- CreateEnum
CREATE TYPE "analytics_event_type" AS ENUM ('PAGE_VIEW', 'SCHOOL_SEARCH', 'SCHOOL_SEARCH_CLICK', 'SCHOOL_VIEW');

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "role" "user_role" NOT NULL DEFAULT 'student',
    "profile_type" "track",
    "preferred_locale" "locale" NOT NULL DEFAULT 'vi',
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "code" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "user_permissions" (
    "user_id" UUID NOT NULL,
    "permission_code" TEXT NOT NULL,
    "granted_by" UUID,
    "granted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_permissions_pkey" PRIMARY KEY ("user_id","permission_code")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" BIGSERIAL NOT NULL,
    "actor_id" UUID,
    "actor_email" TEXT,
    "action" "audit_action" NOT NULL,
    "resource" TEXT NOT NULL,
    "resource_id" TEXT,
    "summary" TEXT NOT NULL,
    "changes" JSONB,
    "ip_address" INET,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "regions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "region_translations" (
    "region_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "region_translations_pkey" PRIMARY KEY ("region_id","locale")
);

-- CreateTable
CREATE TABLE "majors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "majors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "major_translations" (
    "major_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "major_translations_pkey" PRIMARY KEY ("major_id","locale")
);

-- CreateTable
CREATE TABLE "schools" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "korean_name" TEXT NOT NULL,
    "region_id" UUID NOT NULL,
    "city" TEXT,
    "address" TEXT,
    "google_maps_url" TEXT,
    "website_url" TEXT,
    "ownership" "school_ownership",
    "founded_year" SMALLINT,
    "top_tier" "school_top_tier",
    "total_students" INTEGER,
    "international_students" INTEGER,
    "has_dormitory" BOOLEAN NOT NULL DEFAULT false,
    "dormitory_fee_min" INTEGER,
    "dormitory_fee_max" INTEGER,
    "application_fee" INTEGER,
    "logo_url" TEXT,
    "cover_url" TEXT,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "featured_order" SMALLINT,
    "status" "content_status" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(6),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_translations" (
    "school_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "short_description" TEXT,
    "overview" TEXT,
    "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "admission_requirements" TEXT,
    "dormitory_info" TEXT,
    "seo_title" TEXT,
    "seo_description" TEXT,

    CONSTRAINT "school_translations_pkey" PRIMARY KEY ("school_id","locale")
);

-- CreateTable
CREATE TABLE "school_programs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "level" "study_level" NOT NULL,
    "program_type" "program_type" NOT NULL GENERATED ALWAYS AS (CASE WHEN "level" = 'LANGUAGE' THEN 'LANGUAGE'::"program_type" ELSE 'MAJOR'::"program_type" END) STORED,
    "major_id" UUID,
    "tuition_amount" INTEGER NOT NULL,
    "tuition_currency" TEXT NOT NULL DEFAULT 'KRW',
    "tuition_period" "tuition_period" NOT NULL,
    "annual_tuition_krw" INTEGER NOT NULL GENERATED ALWAYS AS (CASE "tuition_period" WHEN 'PER_TERM' THEN "tuition_amount" * 4 WHEN 'PER_SEMESTER' THEN "tuition_amount" * 2 ELSE "tuition_amount" END) STORED,
    "topik_min" SMALLINT NOT NULL DEFAULT 0,
    "duration_months" SMALLINT,
    "intakes" "intake_month"[] DEFAULT ARRAY[]::"intake_month"[],
    "instruction_language" "instruction_language" NOT NULL DEFAULT 'KOREAN',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "school_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_program_translations" (
    "program_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "notes" TEXT,

    CONSTRAINT "school_program_translations_pkey" PRIMARY KEY ("program_id","locale")
);

-- CreateTable
CREATE TABLE "school_scholarships" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "discount_percent" SMALLINT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "school_scholarships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "school_scholarship_translations" (
    "scholarship_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "criteria" TEXT,
    "benefit" TEXT,

    CONSTRAINT "school_scholarship_translations_pkey" PRIMARY KEY ("scholarship_id","locale")
);

-- CreateTable
CREATE TABLE "school_media" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "school_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "alt_text" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "school_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_packages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "track" "track" NOT NULL,
    "is_highlighted" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "service_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_package_translations" (
    "package_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "name" TEXT NOT NULL,
    "subtitle" TEXT,
    "badge" TEXT,

    CONSTRAINT "service_package_translations_pkey" PRIMARY KEY ("package_id","locale")
);

-- CreateTable
CREATE TABLE "service_package_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "package_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "service_package_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_package_item_translations" (
    "item_id" UUID NOT NULL,
    "locale" "locale" NOT NULL,
    "content" TEXT NOT NULL,

    CONSTRAINT "service_package_item_translations_pkey" PRIMARY KEY ("item_id","locale")
);

-- CreateTable
CREATE TABLE "favorite_schools" (
    "user_id" UUID NOT NULL,
    "school_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_schools_pkey" PRIMARY KEY ("user_id","school_id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "phone_normalized" TEXT NOT NULL,
    "track" "track" NOT NULL,
    "study_level" "study_level" NOT NULL,
    "visa_type" "visa_type" NOT NULL,
    "source" "lead_source" NOT NULL,
    "locale" "locale" NOT NULL DEFAULT 'vi',
    "last_interest_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "lead_status" NOT NULL DEFAULT 'NEW',
    "internal_note" TEXT,
    "consented_at" TIMESTAMPTZ(6) NOT NULL,
    "user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_interests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lead_id" UUID NOT NULL,
    "service_package_id" UUID,
    "school_id" UUID,
    "source" "lead_source" NOT NULL,
    "locale" "locale" NOT NULL DEFAULT 'vi',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_interests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" BIGSERIAL NOT NULL,
    "type" "analytics_event_type" NOT NULL,
    "visitor_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "path" TEXT NOT NULL,
    "locale" "locale" NOT NULL DEFAULT 'vi',
    "school_id" UUID,
    "metadata" JSONB,
    "referrer_host" TEXT,
    "device_type" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_email_key" ON "profiles"("email");

-- CreateIndex
CREATE INDEX "profiles_role_created_at_idx" ON "profiles"("role", "created_at" DESC);

-- CreateIndex
CREATE INDEX "profiles_profile_type_idx" ON "profiles"("profile_type");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_resource_resource_id_idx" ON "audit_logs"("resource", "resource_id");

-- CreateIndex
CREATE UNIQUE INDEX "regions_code_key" ON "regions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "majors_slug_key" ON "majors"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "schools_slug_key" ON "schools"("slug");

-- CreateIndex
CREATE INDEX "schools_status_is_featured_featured_order_idx" ON "schools"("status", "is_featured", "featured_order");

-- CreateIndex
CREATE INDEX "schools_region_id_idx" ON "schools"("region_id");

-- CreateIndex
CREATE INDEX "schools_top_tier_idx" ON "schools"("top_tier");

-- CreateIndex
CREATE INDEX "schools_status_sort_order_idx" ON "schools"("status", "sort_order");

-- CreateIndex
CREATE INDEX "school_programs_school_id_idx" ON "school_programs"("school_id");

-- CreateIndex
CREATE INDEX "school_programs_level_idx" ON "school_programs"("level");

-- CreateIndex
CREATE INDEX "school_programs_major_id_idx" ON "school_programs"("major_id");

-- CreateIndex
CREATE INDEX "school_programs_annual_tuition_krw_idx" ON "school_programs"("annual_tuition_krw");

-- CreateIndex
CREATE INDEX "school_programs_topik_min_idx" ON "school_programs"("topik_min");

-- CreateIndex
CREATE INDEX "school_programs_program_type_idx" ON "school_programs"("program_type");

-- CreateIndex
CREATE INDEX "school_scholarships_school_id_idx" ON "school_scholarships"("school_id");

-- CreateIndex
CREATE INDEX "school_media_school_id_idx" ON "school_media"("school_id");

-- CreateIndex
CREATE UNIQUE INDEX "service_packages_code_key" ON "service_packages"("code");

-- CreateIndex
CREATE INDEX "service_packages_track_is_published_sort_order_idx" ON "service_packages"("track", "is_published", "sort_order");

-- CreateIndex
CREATE INDEX "service_package_items_package_id_idx" ON "service_package_items"("package_id");

-- CreateIndex
CREATE INDEX "favorite_schools_user_id_created_at_idx" ON "favorite_schools"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "leads_status_created_at_idx" ON "leads"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "leads_track_created_at_idx" ON "leads"("track", "created_at" DESC);

-- CreateIndex
CREATE INDEX "leads_source_idx" ON "leads"("source");

-- CreateIndex
CREATE INDEX "leads_phone_normalized_last_interest_at_idx" ON "leads"("phone_normalized", "last_interest_at" DESC);

-- CreateIndex
CREATE INDEX "lead_interests_lead_id_created_at_idx" ON "lead_interests"("lead_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "lead_interests_school_id_idx" ON "lead_interests"("school_id");

-- CreateIndex
CREATE INDEX "lead_interests_service_package_id_idx" ON "lead_interests"("service_package_id");

-- CreateIndex
CREATE INDEX "analytics_events_type_created_at_idx" ON "analytics_events"("type", "created_at");

-- CreateIndex
CREATE INDEX "analytics_events_created_at_idx" ON "analytics_events"("created_at");

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_permission_code_fkey" FOREIGN KEY ("permission_code") REFERENCES "permissions"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_permissions" ADD CONSTRAINT "user_permissions_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "region_translations" ADD CONSTRAINT "region_translations_region_id_fkey" FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "major_translations" ADD CONSTRAINT "major_translations_major_id_fkey" FOREIGN KEY ("major_id") REFERENCES "majors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools" ADD CONSTRAINT "schools_region_id_fkey" FOREIGN KEY ("region_id") REFERENCES "regions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_translations" ADD CONSTRAINT "school_translations_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_programs" ADD CONSTRAINT "school_programs_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_programs" ADD CONSTRAINT "school_programs_major_id_fkey" FOREIGN KEY ("major_id") REFERENCES "majors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_program_translations" ADD CONSTRAINT "school_program_translations_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "school_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_scholarships" ADD CONSTRAINT "school_scholarships_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_scholarship_translations" ADD CONSTRAINT "school_scholarship_translations_scholarship_id_fkey" FOREIGN KEY ("scholarship_id") REFERENCES "school_scholarships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "school_media" ADD CONSTRAINT "school_media_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_package_translations" ADD CONSTRAINT "service_package_translations_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "service_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_package_items" ADD CONSTRAINT "service_package_items_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "service_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_package_item_translations" ADD CONSTRAINT "service_package_item_translations_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "service_package_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_schools" ADD CONSTRAINT "favorite_schools_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_schools" ADD CONSTRAINT "favorite_schools_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_interests" ADD CONSTRAINT "lead_interests_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_interests" ADD CONSTRAINT "lead_interests_service_package_id_fkey" FOREIGN KEY ("service_package_id") REFERENCES "service_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_interests" ADD CONSTRAINT "lead_interests_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ───────────── Integrity rules Prisma cannot express ─────────────
ALTER TABLE "school_programs" ADD CONSTRAINT "school_programs_topik_min_check" CHECK ("topik_min" BETWEEN 0 AND 6);
ALTER TABLE "school_programs" ADD CONSTRAINT "school_programs_tuition_amount_check" CHECK ("tuition_amount" >= 0);
ALTER TABLE "school_programs" ADD CONSTRAINT "school_programs_major_level_check"
  CHECK (("level" = 'LANGUAGE' AND "major_id" IS NULL) OR ("level" <> 'LANGUAGE' AND "major_id" IS NOT NULL));
ALTER TABLE "schools" ADD CONSTRAINT "schools_featured_order_check" CHECK ("featured_order" IS NULL OR "is_featured" = true);
ALTER TABLE "schools" ADD CONSTRAINT "schools_founded_year_check" CHECK ("founded_year" IS NULL OR "founded_year" BETWEEN 1800 AND 2100);
ALTER TABLE "schools" ADD CONSTRAINT "schools_counts_check" CHECK (coalesce("total_students", 0) >= 0 AND coalesce("international_students", 0) >= 0);
ALTER TABLE "school_scholarships" ADD CONSTRAINT "school_scholarships_discount_check" CHECK ("discount_percent" IS NULL OR "discount_percent" BETWEEN 0 AND 100);
ALTER TABLE "lead_interests" ADD CONSTRAINT "lead_interests_target_check" CHECK (NOT ("service_package_id" IS NOT NULL AND "school_id" IS NOT NULL));

-- Trigram indexes for keyword search (all locales + Korean name) and the major filter search box.
CREATE INDEX "school_translations_name_trgm_idx" ON "school_translations" USING gin ("name" gin_trgm_ops);
CREATE INDEX "schools_korean_name_trgm_idx" ON "schools" USING gin ("korean_name" gin_trgm_ops);
CREATE INDEX "major_translations_name_trgm_idx" ON "major_translations" USING gin ("name" gin_trgm_ops);
CREATE INDEX "analytics_events_school_idx" ON "analytics_events" ("school_id", "created_at")
  WHERE "type" IN ('SCHOOL_VIEW', 'SCHOOL_SEARCH_CLICK');

-- ───────────── Supabase-only parts (skipped on a plain Postgres used for tests) ─────────────
DO $$
DECLARE t record;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    -- profiles.id = auth.users.id
    EXECUTE 'ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_auth_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE';

    -- Every new auth user gets a student profile (admins are promoted by the backend).
    EXECUTE $f$
      CREATE OR REPLACE FUNCTION public.handle_new_auth_user() RETURNS trigger
      LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $body$
      BEGIN
        INSERT INTO public.profiles (id, email, full_name, role, updated_at)
        VALUES (NEW.id, NEW.email,
                coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
                'student', now())
        ON CONFLICT (id) DO NOTHING;
        RETURN NEW;
      END;
      $body$;
    $f$;
    EXECUTE 'DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users';
    EXECUTE 'CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user()';
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated';
  END IF;

  -- RLS on every public table, no policies → anon/authenticated keys cannot read or write. Only the backend role can.
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
