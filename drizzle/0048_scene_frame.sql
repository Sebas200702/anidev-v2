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
--> statement-breakpoint
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'scene_frame_anime_id_anime_mal_id_fk') THEN
		ALTER TABLE "scene_frame" ADD CONSTRAINT "scene_frame_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "scene_frame_anime_episode_pts_uq" ON "scene_frame" USING btree ("anime_id","episode","pts_ms");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b0_idx" ON "scene_frame" USING btree ("b0");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b1_idx" ON "scene_frame" USING btree ("b1");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b2_idx" ON "scene_frame" USING btree ("b2");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b3_idx" ON "scene_frame" USING btree ("b3");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b4_idx" ON "scene_frame" USING btree ("b4");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b5_idx" ON "scene_frame" USING btree ("b5");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b6_idx" ON "scene_frame" USING btree ("b6");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scene_frame_b7_idx" ON "scene_frame" USING btree ("b7");
