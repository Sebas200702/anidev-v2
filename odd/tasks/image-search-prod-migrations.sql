-- Image search: production migrations 0046-0050 (anime_media_hash,
-- image_search_learned_hash, scene_frame, scene_frame_segment, scene_coverage).
-- Same SQL as drizzle/0046_anime_media_hash.sql ... drizzle/0050_scene_coverage.sql
-- (statement breakpoints stripped), plus the matching rows in
-- drizzle.__drizzle_migrations so a later `drizzle-kit migrate` sees them as applied.
--
-- Usage:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f odd/tasks/image-search-prod-migrations.sql
--
-- Idempotent: every statement uses IF NOT EXISTS / guarded DO blocks and each
-- journal row is inserted only when its hash is missing; a second run changes nothing.
-- Single transaction (BEGIN/COMMIT): any failure rolls everything back. No statement
-- needs CONCURRENTLY: all objects are new, or are indexes on empty new tables,
-- except anime_media_src_idx on anime_media (a plain, short build; run off-peak).
-- No DROP/DELETE/TRUNCATE of existing data.
--
-- Guard: master's last migration (0045_known_butterfly, when=1797630587979) must be
-- registered first. Drizzle only applies migrations newer than max(created_at), so
-- registering ours before 0045 would make it skip 0045 forever.

BEGIN;
SET LOCAL lock_timeout = '10s';

DO $$
BEGIN
  IF coalesce((SELECT max(created_at) FROM drizzle.__drizzle_migrations), 0) < 1797630587979 THEN
    RAISE EXCEPTION 'Apply master migrations through 0045_known_butterfly first (max created_at < 1797630587979)';
  END IF;
END $$;

-- === 0046_anime_media_hash ===
CREATE TABLE IF NOT EXISTS "anime_media_hash" (
	"media_id" integer PRIMARY KEY NOT NULL,
	"anime_id" integer NOT NULL,
	"src" text NOT NULL,
	"status" text NOT NULL,
	"error" text,
	"sha256" text,
	"phash" bigint,
	"dhash" bigint,
	"byte_size" integer,
	"hash_version" smallint NOT NULL,
	"hashed_at" timestamp with time zone DEFAULT now() NOT NULL
);
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'anime_media_hash_media_id_anime_media_id_fk') THEN
		ALTER TABLE "anime_media_hash" ADD CONSTRAINT "anime_media_hash_media_id_anime_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."anime_media"("id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'anime_media_hash_anime_id_anime_mal_id_fk') THEN
		ALTER TABLE "anime_media_hash" ADD CONSTRAINT "anime_media_hash_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
CREATE INDEX IF NOT EXISTS "anime_media_hash_sha256_idx" ON "anime_media_hash" USING btree ("sha256");

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT '8ff73ce884d184154a6c7a6b0b180d2a0d4c8ab2fdb86b88ce7dafe0c836291a', 1797873837000
WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '8ff73ce884d184154a6c7a6b0b180d2a0d4c8ab2fdb86b88ce7dafe0c836291a');

-- === 0047_image_search_learned_hash ===
CREATE TABLE IF NOT EXISTS "image_search_learned_hash" (
	"id" serial PRIMARY KEY NOT NULL,
	"anime_id" integer NOT NULL,
	"sha256" text NOT NULL,
	"phash" bigint NOT NULL,
	"dhash" bigint NOT NULL,
	"source" text NOT NULL,
	"status" text NOT NULL,
	"user_id" text,
	"confidence" real,
	"hit_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'image_search_learned_hash_anime_id_anime_mal_id_fk') THEN
		ALTER TABLE "image_search_learned_hash" ADD CONSTRAINT "image_search_learned_hash_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'image_search_learned_hash_user_id_user_id_fk') THEN
		ALTER TABLE "image_search_learned_hash" ADD CONSTRAINT "image_search_learned_hash_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
CREATE INDEX IF NOT EXISTS "image_search_learned_hash_sha256_idx" ON "image_search_learned_hash" USING btree ("sha256");
CREATE UNIQUE INDEX IF NOT EXISTS "image_search_learned_hash_entry_unique" ON "image_search_learned_hash" USING btree ("sha256","anime_id","source",coalesce("user_id", ''));
CREATE INDEX IF NOT EXISTS "anime_media_src_idx" ON "anime_media" USING btree ("src");

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT '76204b5eac67f2d826ea5b8fb48496b4e26ea11ff75094169906b9fa1563a5c2', 1797873838000
WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '76204b5eac67f2d826ea5b8fb48496b4e26ea11ff75094169906b9fa1563a5c2');

-- === 0048_scene_frame ===
CREATE TABLE IF NOT EXISTS "scene_frame" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"anime_id" integer NOT NULL,
	"episode" integer NOT NULL,
	"pts_ms" integer NOT NULL,
	"phash" bigint NOT NULL,
	"dhash" bigint NOT NULL,
	"source" text,
	"b0" smallint GENERATED ALWAYS AS (((((phash >> 0) & 65535) - 32768)::smallint)) STORED,
	"b1" smallint GENERATED ALWAYS AS (((((phash >> 16) & 65535) - 32768)::smallint)) STORED,
	"b2" smallint GENERATED ALWAYS AS (((((phash >> 32) & 65535) - 32768)::smallint)) STORED,
	"b3" smallint GENERATED ALWAYS AS (((((phash >> 48) & 65535) - 32768)::smallint)) STORED,
	"b4" smallint GENERATED ALWAYS AS (((((dhash >> 0) & 65535) - 32768)::smallint)) STORED,
	"b5" smallint GENERATED ALWAYS AS (((((dhash >> 16) & 65535) - 32768)::smallint)) STORED,
	"b6" smallint GENERATED ALWAYS AS (((((dhash >> 32) & 65535) - 32768)::smallint)) STORED,
	"b7" smallint GENERATED ALWAYS AS (((((dhash >> 48) & 65535) - 32768)::smallint)) STORED
);
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'scene_frame_anime_id_anime_mal_id_fk') THEN
		ALTER TABLE "scene_frame" ADD CONSTRAINT "scene_frame_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "scene_frame_anime_episode_pts_uq" ON "scene_frame" USING btree ("anime_id","episode","pts_ms");
CREATE INDEX IF NOT EXISTS "scene_frame_b0_idx" ON "scene_frame" USING btree ("b0");
CREATE INDEX IF NOT EXISTS "scene_frame_b1_idx" ON "scene_frame" USING btree ("b1");
CREATE INDEX IF NOT EXISTS "scene_frame_b2_idx" ON "scene_frame" USING btree ("b2");
CREATE INDEX IF NOT EXISTS "scene_frame_b3_idx" ON "scene_frame" USING btree ("b3");
CREATE INDEX IF NOT EXISTS "scene_frame_b4_idx" ON "scene_frame" USING btree ("b4");
CREATE INDEX IF NOT EXISTS "scene_frame_b5_idx" ON "scene_frame" USING btree ("b5");
CREATE INDEX IF NOT EXISTS "scene_frame_b6_idx" ON "scene_frame" USING btree ("b6");
CREATE INDEX IF NOT EXISTS "scene_frame_b7_idx" ON "scene_frame" USING btree ("b7");

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT 'bb3d28865d9f71000f91580bca107cb1f7d1354f0c4cfa74916bc41ab4efc737', 1797873839000
WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'bb3d28865d9f71000f91580bca107cb1f7d1354f0c4cfa74916bc41ab4efc737');

-- === 0049_scene_frame_segment ===
ALTER TABLE "scene_frame" ADD COLUMN IF NOT EXISTS "segment" text;
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'scene_frame_segment_chk') THEN
		ALTER TABLE "scene_frame" ADD CONSTRAINT "scene_frame_segment_chk" CHECK ("scene_frame"."segment" in ('op', 'ed'));
	END IF;
END $$;

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT 'a4dbf1cb5bd6de522ec8deede18c5d7679c23de163a92bd4fc3a7338581d3f32', 1797873840000
WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'a4dbf1cb5bd6de522ec8deede18c5d7679c23de163a92bd4fc3a7338581d3f32');

-- === 0050_scene_coverage ===
CREATE TABLE IF NOT EXISTS "scene_coverage" (
	"anime_id" integer NOT NULL,
	"episode" integer NOT NULL,
	"covered" int4multirange NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scene_coverage_anime_id_episode_pk" PRIMARY KEY("anime_id","episode")
);

INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
SELECT 'fcf107818fbc64cb1f9f4a463f13723a4dbdddaf6629599ec072cead48bc5e3f', 1797873841000
WHERE NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = 'fcf107818fbc64cb1f9f4a463f13723a4dbdddaf6629599ec072cead48bc5e3f');

COMMIT;
