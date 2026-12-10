CREATE TABLE "search_query_stats" (
	"path" text PRIMARY KEY NOT NULL,
	"runs" integer DEFAULT 1 NOT NULL,
	"first_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_seen_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "anime_mal_id_rating_members_idx" ON "anime" USING btree ("mal_id","rating","members");--> statement-breakpoint
CREATE INDEX "anime_title_lower_idx" ON "anime" USING btree (lower("title"));--> statement-breakpoint
CREATE INDEX "anime_title_english_lower_idx" ON "anime" USING btree (lower("title_english"));--> statement-breakpoint
CREATE INDEX "artist_name_trgm_idx" ON "artist" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "music_title_search_trgm_idx" ON "music" USING gin (replace(lower(coalesce("title", '')), ' ', '') gin_trgm_ops);