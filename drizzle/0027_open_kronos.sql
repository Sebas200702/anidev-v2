CREATE TABLE "music_play" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"music_id" integer NOT NULL,
	"user_id" text,
	"played_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source" text DEFAULT 'full' NOT NULL,
	CONSTRAINT "music_play_source_check" CHECK ("music_play"."source" IN ('full', 'preview'))
);
--> statement-breakpoint
ALTER TABLE "music_play" ADD CONSTRAINT "music_play_music_id_music_id_fk" FOREIGN KEY ("music_id") REFERENCES "public"."music"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_play" ADD CONSTRAINT "music_play_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "music_play_music_played_idx" ON "music_play" USING btree ("music_id","played_at");--> statement-breakpoint
CREATE INDEX "music_play_played_idx" ON "music_play" USING btree ("played_at");--> statement-breakpoint
CREATE INDEX "music_play_user_played_idx" ON "music_play" USING btree ("user_id","played_at");