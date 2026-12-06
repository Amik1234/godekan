import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_contests_genre" AS ENUM('prose', 'poetry');
  CREATE TYPE "public"."enum_contests_language" AS ENUM('all', 'russian', 'tabasaran', 'avar', 'lezgin', 'dargin', 'azerbaijani', 'kumyk', 'lak', 'other');
  CREATE TYPE "public"."enum_contests_stage" AS ENUM('submissions', 'voting', 'finished');
  CREATE TYPE "public"."enum_contest_entries_language" AS ENUM('russian', 'tabasaran', 'avar', 'lezgin', 'dargin', 'azerbaijani', 'kumyk', 'lak', 'other');
  CREATE TYPE "public"."enum_duels_language" AS ENUM('russian', 'tabasaran', 'avar', 'lezgin', 'dargin', 'azerbaijani', 'kumyk', 'lak', 'other');
  CREATE TYPE "public"."enum_duels_genre" AS ENUM('prose', 'poetry');
  CREATE TYPE "public"."enum_duels_status" AS ENUM('open', 'writing', 'voting', 'finished', 'cancelled');
  CREATE TYPE "public"."enum_duels_winner" AS ENUM('challenger', 'opponent', 'draw');
  CREATE TYPE "public"."enum_duel_votes_side" AS ENUM('challenger', 'opponent');
  CREATE TYPE "public"."enum_tournaments_format" AS ENUM('round-robin', 'knockout');
  CREATE TYPE "public"."enum_tournaments_status" AS ENUM('registration', 'active', 'finished');
  CREATE TABLE "contests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"genre" "enum_contests_genre" NOT NULL,
  	"language" "enum_contests_language" DEFAULT 'all',
  	"stage" "enum_contests_stage" DEFAULT 'submissions' NOT NULL,
  	"submissions_deadline" timestamp(3) with time zone,
  	"voting_deadline" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "contest_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"contest_id" integer NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"language" "enum_contest_entries_language" NOT NULL,
  	"author_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "contest_votes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"contest_id" integer NOT NULL,
  	"entry_id" integer NOT NULL,
  	"voter_id" integer NOT NULL,
  	"score" numeric NOT NULL,
  	"review_text" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "duels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"topic" varchar,
  	"topic_agreed_by_challenger" boolean DEFAULT false,
  	"topic_agreed_by_opponent" boolean DEFAULT false,
  	"language" "enum_duels_language" DEFAULT 'russian' NOT NULL,
  	"genre" "enum_duels_genre" NOT NULL,
  	"status" "enum_duels_status" DEFAULT 'open' NOT NULL,
  	"challenger_id" integer NOT NULL,
  	"opponent_id" integer,
  	"submission_deadline" timestamp(3) with time zone,
  	"voting_deadline" timestamp(3) with time zone,
  	"challenger_text" varchar,
  	"opponent_text" varchar,
  	"winner" "enum_duels_winner",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "duel_votes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"duel_id" integer NOT NULL,
  	"voter_id" integer NOT NULL,
  	"side" "enum_duel_votes_side" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tournaments_teams" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"captain_id" integer NOT NULL
  );
  
  CREATE TABLE "tournaments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"format" "enum_tournaments_format" DEFAULT 'round-robin' NOT NULL,
  	"status" "enum_tournaments_status" DEFAULT 'registration' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tournaments_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"duels_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contests_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contest_entries_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contest_votes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "duels_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "duel_votes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tournaments_id" integer;
  ALTER TABLE "contest_entries" ADD CONSTRAINT "contest_entries_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contest_entries" ADD CONSTRAINT "contest_entries_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contest_votes" ADD CONSTRAINT "contest_votes_contest_id_contests_id_fk" FOREIGN KEY ("contest_id") REFERENCES "public"."contests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contest_votes" ADD CONSTRAINT "contest_votes_entry_id_contest_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."contest_entries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contest_votes" ADD CONSTRAINT "contest_votes_voter_id_users_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "duels" ADD CONSTRAINT "duels_challenger_id_users_id_fk" FOREIGN KEY ("challenger_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "duels" ADD CONSTRAINT "duels_opponent_id_users_id_fk" FOREIGN KEY ("opponent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "duel_votes" ADD CONSTRAINT "duel_votes_duel_id_duels_id_fk" FOREIGN KEY ("duel_id") REFERENCES "public"."duels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "duel_votes" ADD CONSTRAINT "duel_votes_voter_id_users_id_fk" FOREIGN KEY ("voter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tournaments_teams" ADD CONSTRAINT "tournaments_teams_captain_id_users_id_fk" FOREIGN KEY ("captain_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tournaments_teams" ADD CONSTRAINT "tournaments_teams_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tournaments_rels" ADD CONSTRAINT "tournaments_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tournaments_rels" ADD CONSTRAINT "tournaments_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tournaments_rels" ADD CONSTRAINT "tournaments_rels_duels_fk" FOREIGN KEY ("duels_id") REFERENCES "public"."duels"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "contests_slug_idx" ON "contests" USING btree ("slug");
  CREATE INDEX "contests_stage_idx" ON "contests" USING btree ("stage");
  CREATE INDEX "contests_updated_at_idx" ON "contests" USING btree ("updated_at");
  CREATE INDEX "contests_created_at_idx" ON "contests" USING btree ("created_at");
  CREATE INDEX "contest_entries_contest_idx" ON "contest_entries" USING btree ("contest_id");
  CREATE INDEX "contest_entries_author_idx" ON "contest_entries" USING btree ("author_id");
  CREATE INDEX "contest_entries_updated_at_idx" ON "contest_entries" USING btree ("updated_at");
  CREATE INDEX "contest_entries_created_at_idx" ON "contest_entries" USING btree ("created_at");
  CREATE INDEX "contest_votes_contest_idx" ON "contest_votes" USING btree ("contest_id");
  CREATE INDEX "contest_votes_entry_idx" ON "contest_votes" USING btree ("entry_id");
  CREATE INDEX "contest_votes_voter_idx" ON "contest_votes" USING btree ("voter_id");
  CREATE INDEX "contest_votes_updated_at_idx" ON "contest_votes" USING btree ("updated_at");
  CREATE INDEX "contest_votes_created_at_idx" ON "contest_votes" USING btree ("created_at");
  CREATE UNIQUE INDEX "entry_voter_idx" ON "contest_votes" USING btree ("entry_id","voter_id");
  CREATE INDEX "duels_status_idx" ON "duels" USING btree ("status");
  CREATE INDEX "duels_challenger_idx" ON "duels" USING btree ("challenger_id");
  CREATE INDEX "duels_opponent_idx" ON "duels" USING btree ("opponent_id");
  CREATE INDEX "duels_updated_at_idx" ON "duels" USING btree ("updated_at");
  CREATE INDEX "duels_created_at_idx" ON "duels" USING btree ("created_at");
  CREATE INDEX "duel_votes_duel_idx" ON "duel_votes" USING btree ("duel_id");
  CREATE INDEX "duel_votes_voter_idx" ON "duel_votes" USING btree ("voter_id");
  CREATE INDEX "duel_votes_updated_at_idx" ON "duel_votes" USING btree ("updated_at");
  CREATE INDEX "duel_votes_created_at_idx" ON "duel_votes" USING btree ("created_at");
  CREATE UNIQUE INDEX "duel_voter_idx" ON "duel_votes" USING btree ("duel_id","voter_id");
  CREATE INDEX "tournaments_teams_order_idx" ON "tournaments_teams" USING btree ("_order");
  CREATE INDEX "tournaments_teams_parent_id_idx" ON "tournaments_teams" USING btree ("_parent_id");
  CREATE INDEX "tournaments_teams_captain_idx" ON "tournaments_teams" USING btree ("captain_id");
  CREATE UNIQUE INDEX "tournaments_slug_idx" ON "tournaments" USING btree ("slug");
  CREATE INDEX "tournaments_status_idx" ON "tournaments" USING btree ("status");
  CREATE INDEX "tournaments_updated_at_idx" ON "tournaments" USING btree ("updated_at");
  CREATE INDEX "tournaments_created_at_idx" ON "tournaments" USING btree ("created_at");
  CREATE INDEX "tournaments_rels_order_idx" ON "tournaments_rels" USING btree ("order");
  CREATE INDEX "tournaments_rels_parent_idx" ON "tournaments_rels" USING btree ("parent_id");
  CREATE INDEX "tournaments_rels_path_idx" ON "tournaments_rels" USING btree ("path");
  CREATE INDEX "tournaments_rels_users_id_idx" ON "tournaments_rels" USING btree ("users_id");
  CREATE INDEX "tournaments_rels_duels_id_idx" ON "tournaments_rels" USING btree ("duels_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contests_fk" FOREIGN KEY ("contests_id") REFERENCES "public"."contests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contest_entries_fk" FOREIGN KEY ("contest_entries_id") REFERENCES "public"."contest_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contest_votes_fk" FOREIGN KEY ("contest_votes_id") REFERENCES "public"."contest_votes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_duels_fk" FOREIGN KEY ("duels_id") REFERENCES "public"."duels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_duel_votes_fk" FOREIGN KEY ("duel_votes_id") REFERENCES "public"."duel_votes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tournaments_fk" FOREIGN KEY ("tournaments_id") REFERENCES "public"."tournaments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_contests_id_idx" ON "payload_locked_documents_rels" USING btree ("contests_id");
  CREATE INDEX "payload_locked_documents_rels_contest_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("contest_entries_id");
  CREATE INDEX "payload_locked_documents_rels_contest_votes_id_idx" ON "payload_locked_documents_rels" USING btree ("contest_votes_id");
  CREATE INDEX "payload_locked_documents_rels_duels_id_idx" ON "payload_locked_documents_rels" USING btree ("duels_id");
  CREATE INDEX "payload_locked_documents_rels_duel_votes_id_idx" ON "payload_locked_documents_rels" USING btree ("duel_votes_id");
  CREATE INDEX "payload_locked_documents_rels_tournaments_id_idx" ON "payload_locked_documents_rels" USING btree ("tournaments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contests" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contest_entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "contest_votes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "duels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "duel_votes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tournaments_teams" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tournaments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tournaments_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "contests" CASCADE;
  DROP TABLE "contest_entries" CASCADE;
  DROP TABLE "contest_votes" CASCADE;
  DROP TABLE "duels" CASCADE;
  DROP TABLE "duel_votes" CASCADE;
  DROP TABLE "tournaments_teams" CASCADE;
  DROP TABLE "tournaments" CASCADE;
  DROP TABLE "tournaments_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contests_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contest_entries_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contest_votes_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_duels_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_duel_votes_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tournaments_fk";
  
  DROP INDEX "payload_locked_documents_rels_contests_id_idx";
  DROP INDEX "payload_locked_documents_rels_contest_entries_id_idx";
  DROP INDEX "payload_locked_documents_rels_contest_votes_id_idx";
  DROP INDEX "payload_locked_documents_rels_duels_id_idx";
  DROP INDEX "payload_locked_documents_rels_duel_votes_id_idx";
  DROP INDEX "payload_locked_documents_rels_tournaments_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contests_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contest_entries_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contest_votes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "duels_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "duel_votes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tournaments_id";
  DROP TYPE "public"."enum_contests_genre";
  DROP TYPE "public"."enum_contests_language";
  DROP TYPE "public"."enum_contests_stage";
  DROP TYPE "public"."enum_contest_entries_language";
  DROP TYPE "public"."enum_duels_language";
  DROP TYPE "public"."enum_duels_genre";
  DROP TYPE "public"."enum_duels_status";
  DROP TYPE "public"."enum_duels_winner";
  DROP TYPE "public"."enum_duel_votes_side";
  DROP TYPE "public"."enum_tournaments_format";
  DROP TYPE "public"."enum_tournaments_status";`)
}
