CREATE TABLE "playlist" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"owner_kind" text DEFAULT 'user' NOT NULL,
	"source_playlist_id" integer,
	"generator_key" text,
	"name" text NOT NULL,
	"description" text,
	"visibility" text DEFAULT 'private' NOT NULL,
	"published_at" timestamp with time zone,
	"like_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "playlist_visibility_check" CHECK ("playlist"."visibility" IN ('private', 'unlisted', 'published')),
	CONSTRAINT "playlist_owner_kind_check" CHECK ("playlist"."owner_kind" IN ('user', 'system')),
	CONSTRAINT "playlist_owner_consistency_check" CHECK (("playlist"."owner_kind" = 'system') = ("playlist"."user_id" IS NULL)),
	CONSTRAINT "playlist_generator_key_check" CHECK (("playlist"."owner_kind" = 'system') = ("playlist"."generator_key" IS NOT NULL)),
	CONSTRAINT "playlist_system_published_check" CHECK ("playlist"."owner_kind" <> 'system' OR "playlist"."visibility" = 'published')
);
--> statement-breakpoint
CREATE TABLE "playlist_like" (
	"playlist_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "playlist_like_playlist_id_user_id_pk" PRIMARY KEY("playlist_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "playlist_track" (
	"playlist_id" integer NOT NULL,
	"music_id" integer NOT NULL,
	"position" integer NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "playlist_track_playlist_id_music_id_pk" PRIMARY KEY("playlist_id","music_id")
);
--> statement-breakpoint
ALTER TABLE "playlist" ADD CONSTRAINT "playlist_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist" ADD CONSTRAINT "playlist_source_playlist_id_playlist_id_fk" FOREIGN KEY ("source_playlist_id") REFERENCES "public"."playlist"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_like" ADD CONSTRAINT "playlist_like_playlist_id_playlist_id_fk" FOREIGN KEY ("playlist_id") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_like" ADD CONSTRAINT "playlist_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_track" ADD CONSTRAINT "playlist_track_playlist_id_playlist_id_fk" FOREIGN KEY ("playlist_id") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_track" ADD CONSTRAINT "playlist_track_music_id_music_id_fk" FOREIGN KEY ("music_id") REFERENCES "public"."music"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "playlist_generator_key_uidx" ON "playlist" USING btree ("generator_key");--> statement-breakpoint
CREATE INDEX "playlist_source_playlist_id_idx" ON "playlist" USING btree ("source_playlist_id");--> statement-breakpoint
CREATE INDEX "playlist_user_id_idx" ON "playlist" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "playlist_visibility_likes_idx" ON "playlist" USING btree ("visibility","like_count" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "playlist_name_search_trgm_idx" ON "playlist" USING gin (replace(lower("name"), ' ', '') gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "playlist_like_user_id_idx" ON "playlist_like" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "playlist_track_playlist_position_idx" ON "playlist_track" USING btree ("playlist_id","position");