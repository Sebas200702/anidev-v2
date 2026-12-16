CREATE TABLE "anime_media_hash" (
	"media_id" integer PRIMARY KEY NOT NULL,
	"anime_id" integer NOT NULL,
	"src" text NOT NULL,
	"status" text NOT NULL,
	"error" text,
	"sha256" text,
	"phash" bigint,
	"dhash" bigint,
	"byte_size" integer,
	"hash_version" smallint NOT NULL,
	"hashed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "anime_media_hash" ADD CONSTRAINT "anime_media_hash_media_id_anime_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."anime_media"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anime_media_hash" ADD CONSTRAINT "anime_media_hash_anime_id_anime_mal_id_fk" FOREIGN KEY ("anime_id") REFERENCES "public"."anime"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "anime_media_hash_sha256_idx" ON "anime_media_hash" USING btree ("sha256");