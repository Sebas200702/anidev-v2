CREATE TABLE "music_like" (
	"music_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "music_like_music_id_user_id_pk" PRIMARY KEY("music_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "music_like" ADD CONSTRAINT "music_like_music_id_music_id_fk" FOREIGN KEY ("music_id") REFERENCES "public"."music"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_like" ADD CONSTRAINT "music_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "music_like_user_id_idx" ON "music_like" USING btree ("user_id");