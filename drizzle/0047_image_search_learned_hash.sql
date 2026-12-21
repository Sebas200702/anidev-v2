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
--> statement-breakpoint
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'image_search_learned_hash_anime_id_anime_mal_id_fk') THEN
		ALTER TABLE "image_search_learned_hash" ADD CONSTRAINT "image_search_learned_hash_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'image_search_learned_hash_user_id_user_id_fk') THEN
		ALTER TABLE "image_search_learned_hash" ADD CONSTRAINT "image_search_learned_hash_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
	END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "image_search_learned_hash_sha256_idx" ON "image_search_learned_hash" USING btree ("sha256");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "image_search_learned_hash_entry_unique" ON "image_search_learned_hash" USING btree ("sha256","anime_id","source",coalesce("user_id", ''));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "anime_media_src_idx" ON "anime_media" USING btree ("src");
