CREATE INDEX IF NOT EXISTS "anime_safe_type_idx" ON "anime" USING btree ("type") WHERE NOT "anime"."is_adult";--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "manga_safe_type_members_idx" ON "manga" USING btree ("type","members" DESC NULLS LAST,"mal_id") WHERE NOT "manga"."is_adult";--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "manga_producer_producer_manga_idx" ON "manga_producer" USING btree ("producer_id") INCLUDE ("manga_id");
