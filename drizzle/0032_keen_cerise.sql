-- Production applies these indexes manually with CREATE INDEX CONCURRENTLY IF NOT EXISTS
-- (no production migration command; see odd/tasks/db-query-optimization-prod-indexes.sql).
-- Note: "rank" ASC is NULLS LAST by default in PostgreSQL, so anime_score_rank_mal_id_idx
-- is equivalent to (score DESC NULLS LAST, rank ASC NULLS LAST, mal_id).
CREATE INDEX "anime_members_mal_id_idx" ON "anime" USING btree ("members" DESC NULLS LAST,"mal_id");--> statement-breakpoint
CREATE INDEX "anime_score_rank_mal_id_idx" ON "anime" USING btree ("score" DESC NULLS LAST,"rank","mal_id");--> statement-breakpoint
CREATE INDEX "anime_airing_popularity_rank_idx" ON "anime" USING btree ((("status" = 'Currently Airing')) DESC NULLS LAST,"popularity_rank") WHERE "anime"."popularity_rank" > 0;--> statement-breakpoint
CREATE INDEX "character_favorites_mal_id_idx" ON "character" USING btree ("favorites" DESC NULLS LAST,"mal_id");--> statement-breakpoint
CREATE INDEX "manga_title_lower_idx" ON "manga" USING btree (lower("title"));--> statement-breakpoint
CREATE INDEX "manga_title_english_lower_idx" ON "manga" USING btree (lower("title_english"));--> statement-breakpoint
CREATE INDEX "manga_members_mal_id_idx" ON "manga" USING btree ("members" DESC NULLS LAST,"mal_id");--> statement-breakpoint
CREATE INDEX "manga_publishing_popularity_rank_idx" ON "manga" USING btree ((("status" = 'currently_publishing')) DESC NULLS LAST,"popularity_rank") WHERE "manga"."popularity_rank" > 0;