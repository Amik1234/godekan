import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "works" ADD COLUMN IF NOT EXISTS "source_file_id" integer;
  DO $$ BEGIN
    ALTER TABLE "works" ADD CONSTRAINT "works_source_file_id_media_id_fk" FOREIGN KEY ("source_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  CREATE INDEX IF NOT EXISTS "works_source_file_idx" ON "works" USING btree ("source_file_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "works" DROP CONSTRAINT "works_source_file_id_media_id_fk";
  
  DROP INDEX "works_source_file_idx";
  ALTER TABLE "works" DROP COLUMN "source_file_id";`)
}
