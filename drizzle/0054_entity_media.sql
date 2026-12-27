CREATE TABLE IF NOT EXISTS "artist_external_ids" (
	"artist_id" integer PRIMARY KEY NOT NULL,
	"animethemes_id" integer,
	"animethemes_slug" text,
	"mal_person_id" integer,
	"anilist_id" integer,
	"anidb_id" integer,
	"ann_id" integer,
	"spotify_id" text,
	"musicbrainz_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "artist_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"artist_id" integer NOT NULL,
	"media_type" text NOT NULL,
	"src" text NOT NULL,
	"size" text,
	"source" text,
	"priority" integer DEFAULT 100 NOT NULL,
	"duplicate_of" integer
);
--> statement-breakpoint
ALTER TABLE "character_media" ADD COLUMN IF NOT EXISTS "duplicate_of" integer;--> statement-breakpoint
ALTER TABLE "staff_media" ADD COLUMN IF NOT EXISTS "duplicate_of" integer;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_external_ids" ADD CONSTRAINT "artist_external_ids_artist_id_artist_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artist"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_media" ADD CONSTRAINT "artist_media_artist_id_artist_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artist"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_media" ADD CONSTRAINT "artist_media_duplicate_of_artist_media_id_fk" FOREIGN KEY ("duplicate_of") REFERENCES "public"."artist_media"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "artist_media_artist_id_type_priority_idx" ON "artist_media" USING btree ("artist_id","media_type","priority");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "artist_media_entity_type_src_unique" ON "artist_media" USING btree ("artist_id","media_type","src");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "artist_media_duplicate_of_idx" ON "artist_media" USING btree ("duplicate_of") WHERE "artist_media"."duplicate_of" IS NOT NULL;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "character_media" ADD CONSTRAINT "character_media_duplicate_of_character_media_id_fk" FOREIGN KEY ("duplicate_of") REFERENCES "public"."character_media"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "staff_media" ADD CONSTRAINT "staff_media_duplicate_of_staff_media_id_fk" FOREIGN KEY ("duplicate_of") REFERENCES "public"."staff_media"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "character_media_duplicate_of_idx" ON "character_media" USING btree ("duplicate_of") WHERE "character_media"."duplicate_of" IS NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "staff_media_duplicate_of_idx" ON "staff_media" USING btree ("duplicate_of") WHERE "staff_media"."duplicate_of" IS NOT NULL;