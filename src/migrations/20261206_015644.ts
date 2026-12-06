import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_journal_issues_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_nominations_status" AS ENUM('open', 'closed');
  CREATE TABLE "journal_issues" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"issue_number" numeric NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"status" "enum_journal_issues_status" DEFAULT 'draft' NOT NULL,
  	"editorial_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "journal_issues_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"works_id" integer
  );
  
  CREATE TABLE "nominations_nominees" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"author_id" integer NOT NULL,
  	"work_id" integer,
  	"is_winner" boolean DEFAULT false,
  	"citation" varchar
  );
  
  CREATE TABLE "nominations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"year" numeric NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"status" "enum_nominations_status" DEFAULT 'open' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "journal_issues_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "nominations_id" integer;
  ALTER TABLE "journal_issues_rels" ADD CONSTRAINT "journal_issues_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."journal_issues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "journal_issues_rels" ADD CONSTRAINT "journal_issues_rels_works_fk" FOREIGN KEY ("works_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nominations_nominees" ADD CONSTRAINT "nominations_nominees_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nominations_nominees" ADD CONSTRAINT "nominations_nominees_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nominations_nominees" ADD CONSTRAINT "nominations_nominees_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nominations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "journal_issues_slug_idx" ON "journal_issues" USING btree ("slug");
  CREATE INDEX "journal_issues_status_idx" ON "journal_issues" USING btree ("status");
  CREATE INDEX "journal_issues_updated_at_idx" ON "journal_issues" USING btree ("updated_at");
  CREATE INDEX "journal_issues_created_at_idx" ON "journal_issues" USING btree ("created_at");
  CREATE INDEX "journal_issues_rels_order_idx" ON "journal_issues_rels" USING btree ("order");
  CREATE INDEX "journal_issues_rels_parent_idx" ON "journal_issues_rels" USING btree ("parent_id");
  CREATE INDEX "journal_issues_rels_path_idx" ON "journal_issues_rels" USING btree ("path");
  CREATE INDEX "journal_issues_rels_works_id_idx" ON "journal_issues_rels" USING btree ("works_id");
  CREATE INDEX "nominations_nominees_order_idx" ON "nominations_nominees" USING btree ("_order");
  CREATE INDEX "nominations_nominees_parent_id_idx" ON "nominations_nominees" USING btree ("_parent_id");
  CREATE INDEX "nominations_nominees_author_idx" ON "nominations_nominees" USING btree ("author_id");
  CREATE INDEX "nominations_nominees_work_idx" ON "nominations_nominees" USING btree ("work_id");
  CREATE INDEX "nominations_year_idx" ON "nominations" USING btree ("year");
  CREATE UNIQUE INDEX "nominations_slug_idx" ON "nominations" USING btree ("slug");
  CREATE INDEX "nominations_updated_at_idx" ON "nominations" USING btree ("updated_at");
  CREATE INDEX "nominations_created_at_idx" ON "nominations" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_journal_issues_fk" FOREIGN KEY ("journal_issues_id") REFERENCES "public"."journal_issues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_nominations_fk" FOREIGN KEY ("nominations_id") REFERENCES "public"."nominations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_journal_issues_id_idx" ON "payload_locked_documents_rels" USING btree ("journal_issues_id");
  CREATE INDEX "payload_locked_documents_rels_nominations_id_idx" ON "payload_locked_documents_rels" USING btree ("nominations_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "journal_issues" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "journal_issues_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "nominations_nominees" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "nominations" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "journal_issues" CASCADE;
  DROP TABLE "journal_issues_rels" CASCADE;
  DROP TABLE "nominations_nominees" CASCADE;
  DROP TABLE "nominations" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_journal_issues_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_nominations_fk";
  
  DROP INDEX "payload_locked_documents_rels_journal_issues_id_idx";
  DROP INDEX "payload_locked_documents_rels_nominations_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "journal_issues_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "nominations_id";
  DROP TYPE "public"."enum_journal_issues_status";
  DROP TYPE "public"."enum_nominations_status";`)
}
