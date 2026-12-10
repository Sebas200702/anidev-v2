CREATE INDEX "anime_mal_id_rating_members_idx" ON "anime" USING btree ("mal_id","rating","members");--> statement-breakpoint
CREATE INDEX "anime_title_lower_idx" ON "anime" USING btree (lower("title"));--> statement-breakpoint
CREATE INDEX "anime_title_english_lower_idx" ON "anime" USING btree (lower("title_english"));