ALTER TABLE "anime_external_ids" DROP CONSTRAINT "anime_external_ids_anime_id_anime_mal_id_fk";
--> statement-breakpoint
ALTER TABLE "artist" DROP CONSTRAINT "artist_mal_id_staff_mal_id_fk";
--> statement-breakpoint
ALTER TABLE "manga_external_ids" DROP CONSTRAINT "manga_external_ids_manga_id_manga_mal_id_fk";
--> statement-breakpoint
ALTER TABLE "anime_external_ids" ADD CONSTRAINT "anime_external_ids_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artist" ADD CONSTRAINT "artist_mal_id_staff_mal_id_fk" FOREIGN KEY ("mal_id") REFERENCES "public"."staff"("mal_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga_external_ids" ADD CONSTRAINT "manga_external_ids_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "anime_demographic_demographic_id_idx" ON "anime_demographic" USING btree ("demographic_id");--> statement-breakpoint
CREATE INDEX "anime_genre_genre_id_idx" ON "anime_genre" USING btree ("genre_id");--> statement-breakpoint
CREATE INDEX "anime_music_music_id_idx" ON "anime_music" USING btree ("music_id");--> statement-breakpoint
CREATE INDEX "anime_producer_producer_id_idx" ON "anime_producer" USING btree ("producer_id","role");--> statement-breakpoint
CREATE INDEX "anime_relation_related_anime_id_idx" ON "anime_relation" USING btree ("related_anime_id");--> statement-breakpoint
CREATE INDEX "anime_theme_theme_id_idx" ON "anime_theme" USING btree ("theme_id");--> statement-breakpoint
CREATE INDEX "manga_demographic_demographic_id_idx" ON "manga_demographic" USING btree ("demographic_id");--> statement-breakpoint
CREATE INDEX "manga_genre_genre_id_idx" ON "manga_genre" USING btree ("genre_id");--> statement-breakpoint
CREATE INDEX "manga_producer_producer_id_idx" ON "manga_producer" USING btree ("producer_id","role");--> statement-breakpoint
CREATE INDEX "manga_theme_theme_id_idx" ON "manga_theme" USING btree ("theme_id");--> statement-breakpoint
CREATE INDEX "producer_title_title_trgm_idx" ON "producer_title" USING gin ("title" gin_trgm_ops);