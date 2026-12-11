CREATE TABLE "music_lyric_cut" (
	"id" serial PRIMARY KEY NOT NULL,
	"music_id" integer NOT NULL,
	"cut_key" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"lines" jsonb,
	"confidence" real,
	"duration_ms" integer,
	"attempts" integer DEFAULT 0 NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "music_lyric_cut_music_cut_unique" UNIQUE("music_id","cut_key"),
	CONSTRAINT "music_lyric_cut_status_check" CHECK ("music_lyric_cut"."status" in ('pending', 'aligned', 'plain', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "music_lyrics" (
	"music_id" integer PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"synced" boolean DEFAULT false NOT NULL,
	"lrc" text,
	"plain" text,
	"translation_lrc" text,
	"match_score" real,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "music_lyric_cut" ADD CONSTRAINT "music_lyric_cut_music_id_music_id_fk" FOREIGN KEY ("music_id") REFERENCES "public"."music"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_lyrics" ADD CONSTRAINT "music_lyrics_music_id_music_id_fk" FOREIGN KEY ("music_id") REFERENCES "public"."music"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "music_lyric_cut_status_idx" ON "music_lyric_cut" USING btree ("status");