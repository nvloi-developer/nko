-- CreateEnum
CREATE TYPE "lead_activity_type" AS ENUM ('CREATED', 'CALL', 'ZALO', 'MEETING', 'EMAIL', 'NOTE', 'STATUS_CHANGE', 'ASSIGN', 'CONVERTED');

-- CreateEnum
CREATE TYPE "dossier_phase" AS ENUM ('A', 'B', 'C', 'D', 'E', 'F', 'G');

-- CreateEnum
CREATE TYPE "dossier_status_kind" AS ENUM ('NORMAL', 'SUCCESS_END', 'FAIL_END');

-- CreateEnum
CREATE TYPE "dossier_event_type" AS ENUM ('CREATED', 'STATUS_CHANGE', 'CALL', 'EMAIL', 'NOTE', 'FLAG', 'WITHDRAWN', 'REASSIGNED', 'RELINKED', 'DOCUMENT', 'EDITED');

-- CreateEnum
CREATE TYPE "document_requirement" AS ENUM ('REQUIRED', 'OPTIONAL');

-- CreateEnum
CREATE TYPE "dossier_document_status" AS ENUM ('MISSING', 'SUBMITTED', 'APPROVED', 'NEEDS_FIX');

-- CreateEnum
CREATE TYPE "email_outbox_status" AS ENUM ('PENDING', 'CANCELLED', 'SENT', 'FAILED');

-- AlterEnum
ALTER TYPE "lead_source" ADD VALUE 'HOTLINE';
ALTER TYPE "lead_source" ADD VALUE 'WALK_IN';
ALTER TYPE "lead_source" ADD VALUE 'REFERRAL';
ALTER TYPE "lead_source" ADD VALUE 'FACEBOOK';
ALTER TYPE "lead_source" ADD VALUE 'ZALO';
ALTER TYPE "lead_source" ADD VALUE 'OTHER';

-- Lead status v2: CONTACTED → CONTACTING, CLOSED → LOST, plus CONSULTED / CONSIDERING / NURTURE.
CREATE TYPE "lead_status_new" AS ENUM ('NEW', 'CONTACTING', 'CONSULTED', 'CONSIDERING', 'NURTURE', 'LOST', 'CONVERTED');
ALTER TABLE "leads" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "leads" ALTER COLUMN "status" TYPE "lead_status_new" USING (
  CASE "status"::text WHEN 'CONTACTED' THEN 'CONTACTING' WHEN 'CLOSED' THEN 'LOST' ELSE "status"::text END
)::"lead_status_new";
ALTER TYPE "lead_status" RENAME TO "lead_status_old";
ALTER TYPE "lead_status_new" RENAME TO "lead_status";
DROP TYPE "lead_status_old";
ALTER TABLE "leads" ALTER COLUMN "status" SET DEFAULT 'NEW';

-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "assignee_id" UUID,
ADD COLUMN     "converted_at" TIMESTAMPTZ(6),
ADD COLUMN     "created_by" UUID,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "lost_reason" TEXT,
ADD COLUMN     "next_contact_at" DATE,
ALTER COLUMN "consented_at" DROP NOT NULL;

-- CreateTable
CREATE TABLE "lead_activities" (
    "id" BIGSERIAL NOT NULL,
    "lead_id" UUID NOT NULL,
    "actor_id" UUID,
    "type" "lead_activity_type" NOT NULL,
    "from_status" "lead_status",
    "to_status" "lead_status",
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dossier_statuses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "phase" "dossier_phase" NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "for_vn" BOOLEAN NOT NULL DEFAULT true,
    "for_kr" BOOLEAN NOT NULL DEFAULT true,
    "requires_call" BOOLEAN NOT NULL DEFAULT false,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "email_subject" TEXT NOT NULL,
    "email_body" TEXT NOT NULL,
    "kind" "dossier_status_kind" NOT NULL DEFAULT 'NORMAL',
    "branch_group" TEXT,
    "marks_paid" BOOLEAN NOT NULL DEFAULT false,
    "is_setback" BOOLEAN NOT NULL DEFAULT false,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "dossier_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_templates" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "dossier_code_counters" (
    "year" SMALLINT NOT NULL,
    "last" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "dossier_code_counters_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "dossiers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "lead_id" UUID,
    "student_id" UUID,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "phone_normalized" TEXT NOT NULL,
    "email" TEXT,
    "source" "lead_source",
    "track" "track" NOT NULL,
    "study_level" "study_level" NOT NULL,
    "school_id" UUID,
    "major" TEXT,
    "intake_year" SMALLINT,
    "intake_month" "intake_month",
    "status_id" UUID NOT NULL,
    "status_changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "need_more" BOOLEAN NOT NULL DEFAULT false,
    "on_hold" BOOLEAN NOT NULL DEFAULT false,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "withdrawn_at" TIMESTAMPTZ(6),
    "withdrawn_reason" TEXT,
    "closed_at" TIMESTAMPTZ(6),
    "assignee_id" UUID,
    "previous_dossier_id" UUID,
    "upload_consented_at" TIMESTAMPTZ(6),
    "created_by" UUID,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "dossiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dossier_events" (
    "id" BIGSERIAL NOT NULL,
    "dossier_id" UUID NOT NULL,
    "actor_id" UUID,
    "by_student" BOOLEAN NOT NULL DEFAULT false,
    "type" "dossier_event_type" NOT NULL,
    "from_status_id" UUID,
    "to_status_id" UUID,
    "note" TEXT,
    "is_internal" BOOLEAN NOT NULL DEFAULT false,
    "meta" JSONB,
    "undone_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dossier_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "guide" TEXT,
    "form_file_path" TEXT,
    "form_file_name" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "document_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_requirements" (
    "track" "track" NOT NULL,
    "study_level" "study_level" NOT NULL,
    "document_type_id" UUID NOT NULL,
    "requirement" "document_requirement" NOT NULL,

    CONSTRAINT "document_requirements_pkey" PRIMARY KEY ("track","study_level","document_type_id")
);

-- CreateTable
CREATE TABLE "dossier_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "dossier_id" UUID NOT NULL,
    "document_type_id" UUID NOT NULL,
    "requirement" "document_requirement" NOT NULL,
    "status" "dossier_document_status" NOT NULL DEFAULT 'MISSING',
    "feedback" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "dossier_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dossier_files" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "document_id" UUID NOT NULL,
    "storage_path" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "uploaded_by" UUID,
    "by_student" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dossier_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_access_logs" (
    "id" BIGSERIAL NOT NULL,
    "file_id" UUID NOT NULL,
    "actor_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_outbox" (
    "id" BIGSERIAL NOT NULL,
    "dossier_id" UUID,
    "event_id" BIGINT,
    "to_email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "email_outbox_status" NOT NULL DEFAULT 'PENDING',
    "send_after" TIMESTAMPTZ(6) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lead_activities_lead_id_created_at_idx" ON "lead_activities"("lead_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "dossier_statuses_sort_order_idx" ON "dossier_statuses"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "dossiers_code_key" ON "dossiers"("code");

-- CreateIndex
CREATE UNIQUE INDEX "dossiers_previous_dossier_id_key" ON "dossiers"("previous_dossier_id");

-- CreateIndex
CREATE INDEX "dossiers_assignee_id_closed_at_idx" ON "dossiers"("assignee_id", "closed_at");

-- CreateIndex
CREATE INDEX "dossiers_status_id_idx" ON "dossiers"("status_id");

-- CreateIndex
CREATE INDEX "dossiers_student_id_idx" ON "dossiers"("student_id");

-- CreateIndex
CREATE INDEX "dossiers_closed_at_status_changed_at_idx" ON "dossiers"("closed_at", "status_changed_at");

-- CreateIndex
CREATE INDEX "dossiers_phone_normalized_idx" ON "dossiers"("phone_normalized");

-- CreateIndex
CREATE INDEX "dossier_events_dossier_id_created_at_idx" ON "dossier_events"("dossier_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "dossier_documents_dossier_id_document_type_id_key" ON "dossier_documents"("dossier_id", "document_type_id");

-- CreateIndex


-- CreateIndex
CREATE INDEX "dossier_files_document_id_created_at_idx" ON "dossier_files"("document_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "file_access_logs_file_id_created_at_idx" ON "file_access_logs"("file_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "email_outbox_status_send_after_idx" ON "email_outbox"("status", "send_after");

-- CreateIndex
CREATE INDEX "leads_assignee_id_status_idx" ON "leads"("assignee_id", "status");

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_activities" ADD CONSTRAINT "lead_activities_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_activities" ADD CONSTRAINT "lead_activities_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "dossier_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_previous_dossier_id_fkey" FOREIGN KEY ("previous_dossier_id") REFERENCES "dossiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_events" ADD CONSTRAINT "dossier_events_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "dossiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_events" ADD CONSTRAINT "dossier_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_events" ADD CONSTRAINT "dossier_events_from_status_id_fkey" FOREIGN KEY ("from_status_id") REFERENCES "dossier_statuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_events" ADD CONSTRAINT "dossier_events_to_status_id_fkey" FOREIGN KEY ("to_status_id") REFERENCES "dossier_statuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_requirements" ADD CONSTRAINT "document_requirements_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES "document_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_documents" ADD CONSTRAINT "dossier_documents_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "dossiers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_documents" ADD CONSTRAINT "dossier_documents_document_type_id_fkey" FOREIGN KEY ("document_type_id") REFERENCES "document_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_files" ADD CONSTRAINT "dossier_files_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "dossier_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dossier_files" ADD CONSTRAINT "dossier_files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_access_logs" ADD CONSTRAINT "file_access_logs_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "dossier_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_access_logs" ADD CONSTRAINT "file_access_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_outbox" ADD CONSTRAINT "email_outbox_dossier_id_fkey" FOREIGN KEY ("dossier_id") REFERENCES "dossiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_outbox" ADD CONSTRAINT "email_outbox_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "dossier_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ───────────── Rules Prisma cannot express ─────────────
ALTER TABLE "dossier_statuses" ADD CONSTRAINT "dossier_statuses_track_check" CHECK ("for_vn" OR "for_kr");
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_intake_year_check" CHECK ("intake_year" IS NULL OR "intake_year" BETWEEN 2000 AND 2100);
ALTER TABLE "dossiers" ADD CONSTRAINT "dossiers_withdrawn_check" CHECK (("withdrawn_at" IS NULL) = ("withdrawn_reason" IS NULL));
ALTER TABLE "dossier_files" ADD CONSTRAINT "dossier_files_size_check" CHECK ("size_bytes" > 0);
UPDATE "leads" SET "lost_reason" = 'Khác' WHERE "status" = 'LOST' AND "lost_reason" IS NULL;
ALTER TABLE "leads" ADD CONSTRAINT "leads_lost_reason_check" CHECK ("status" <> 'LOST' OR "lost_reason" IS NOT NULL);
CREATE INDEX "email_outbox_pending_idx" ON "email_outbox" ("send_after") WHERE "status" = 'PENDING';
CREATE INDEX "dossiers_open_idx" ON "dossiers" ("assignee_id", "status_changed_at") WHERE "closed_at" IS NULL;

-- RLS on the new tables too (no policies: only the backend role reads or writes).
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['lead_activities','dossier_statuses','email_templates','dossier_code_counters','dossiers','dossier_events',
                           'document_types','document_requirements','dossier_documents','dossier_files','file_access_logs','email_outbox'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

