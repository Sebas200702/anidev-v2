-- Production apply of migration 0037_manga_chapter_metadata (manga chapter,
-- publication and volume metadata catalog). Additive only: three new tables and three
-- nullable columns on manga_external_ids. Safe to run while the app serves.
--
-- Use this only when production is not migrated with `bun run db:migrate`.
-- It applies drizzle/0037_manga_chapter_metadata.sql verbatim and records the
-- drizzle ledger row (sha256 of the SQL file + journal `when`), so a later
-- `db:migrate` skips it. The guard makes a second run a no-op.
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f odd/tasks/manga-chapter-metadata-prod.sql
--
-- Then run the scraper backfill (anime-scraper-v2 docs/MANGA-CHAPTER-METADATA.md).

BEGIN;

DO $guard$
BEGIN
  IF to_regclass('public.manga_chapter_info') IS NOT NULL THEN
    RAISE EXCEPTION '0037 already applied (manga_chapter_info exists)';
  END IF;
  -- drizzle skips every migration older than the newest ledger row: recording
  -- 0037 while 0032-0036 are missing would make db:migrate skip them forever.
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations
      WHERE created_at IN (1797295215673, 1797295615658, 1797296635916, 1797299482399, 1797306168596)) < 5 THEN
    RAISE EXCEPTION 'apply migrations 0032-0036 first (or run bun run db:migrate, which applies all of them and 0037)';
  END IF;
END
$guard$;

CREATE TABLE "manga_chapter_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"manga_id" integer NOT NULL,
	"number" numeric(8, 2) NOT NULL,
	"volume" numeric(8, 2),
	"title" text,
	"title_native" text,
	"published_at" date,
	"published_official" boolean DEFAULT false NOT NULL,
	"published_by" text,
	"page_count" integer,
	"sources" text[] DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "manga_publication_info" (
	"manga_id" integer PRIMARY KEY NOT NULL,
	"latest_chapter" numeric(8, 2),
	"latest_chapter_at" date,
	"final_volume" integer,
	"total_chapters" integer,
	"licensed" boolean,
	"scanlation_completed" boolean,
	"anime_start" text,
	"anime_end" text,
	"publishers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"magazines" text[] DEFAULT '{}' NOT NULL,
	"sources" text[] DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "manga_volume_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"manga_id" integer NOT NULL,
	"volume" numeric(8, 2) NOT NULL,
	"cover_url" text,
	"cover_locale" text,
	"sources" text[] DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "manga_external_ids" ADD COLUMN "mangadex_id" text;
ALTER TABLE "manga_external_ids" ADD COLUMN "mangaupdates_id" bigint;
ALTER TABLE "manga_external_ids" ADD COLUMN "mangabaka_id" integer;
ALTER TABLE "manga_chapter_info" ADD CONSTRAINT "manga_chapter_info_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "manga_publication_info" ADD CONSTRAINT "manga_publication_info_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "manga_volume_info" ADD CONSTRAINT "manga_volume_info_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;
CREATE UNIQUE INDEX "manga_chapter_info_manga_number_unique" ON "manga_chapter_info" USING btree ("manga_id","number");
CREATE INDEX "manga_chapter_info_published_idx" ON "manga_chapter_info" USING btree ("published_at");
CREATE UNIQUE INDEX "manga_volume_info_manga_volume_unique" ON "manga_volume_info" USING btree ("manga_id","volume");
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('42d2866aacd86e501dc372016df311f1fc5caa13847049db4dcbcb6e28724a06', 1797357926962);

COMMIT;
