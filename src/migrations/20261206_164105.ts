import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_reactions_reaction_key" ADD VALUE IF NOT EXISTS 'banka-meda';
  ALTER TYPE "public"."enum_reactions_reaction_key" ADD VALUE IF NOT EXISTS 'kurdyuk';
  ALTER TYPE "public"."enum_reactions_reaction_key" ADD VALUE IF NOT EXISTS 'kinzhal';
  ALTER TYPE "public"."enum_reactions_reaction_key" ADD VALUE IF NOT EXISTS 'sedlo';
  ALTER TYPE "public"."enum_reactions_reaction_key" ADD VALUE IF NOT EXISTS 'chuvyaki';
  CREATE TABLE IF NOT EXISTS "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  ALTER TABLE "works" ADD COLUMN IF NOT EXISTS "cover_image_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "media_id" integer;
  CREATE INDEX IF NOT EXISTS "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX IF NOT EXISTS "media_filename_idx" ON "media" USING btree ("filename");
  DO $$ BEGIN
    ALTER TABLE "works" ADD CONSTRAINT "works_cover_image_id_media_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  CREATE INDEX IF NOT EXISTS "works_cover_image_idx" ON "works" USING btree ("cover_image_id");
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "media" CASCADE;
  ALTER TABLE "works" DROP CONSTRAINT "works_cover_image_id_media_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_media_fk";
  
  ALTER TABLE "reactions" ALTER COLUMN "reaction_key" SET DATA TYPE text;
  DROP TYPE "public"."enum_reactions_reaction_key";
  CREATE TYPE "public"."enum_reactions_reaction_key" AS ENUM('mudro', 'ognenno', 'tronulo', 'metko', 'dukh-gor', 'v-kopilku');
  ALTER TABLE "reactions" ALTER COLUMN "reaction_key" SET DATA TYPE "public"."enum_reactions_reaction_key" USING "reaction_key"::"public"."enum_reactions_reaction_key";
  DROP INDEX "works_cover_image_idx";
  DROP INDEX "payload_locked_documents_rels_media_id_idx";
  ALTER TABLE "works" DROP COLUMN "cover_image_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "media_id";`)
}
