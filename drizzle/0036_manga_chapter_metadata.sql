CREATE TABLE "manga_chapter_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"manga_id" integer NOT NULL,
	"number" numeric(8, 2) NOT NULL,
	"volume" numeric(8, 2),
	"title" text,
	"title_native" text,
	"published_at" date,
	"published_official" boolean DEFAULT false NOT NULL,
	"published_by" text,
	"page_count" integer,
	"sources" text[] DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manga_publication_info" (
	"manga_id" integer PRIMARY KEY NOT NULL,
	"latest_chapter" numeric(8, 2),
	"latest_chapter_at" date,
	"final_volume" integer,
	"total_chapters" integer,
	"licensed" boolean,
	"scanlation_completed" boolean,
	"anime_start" text,
	"anime_end" text,
	"publishers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"magazines" text[] DEFAULT '{}' NOT NULL,
	"sources" text[] DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manga_volume_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"manga_id" integer NOT NULL,
	"volume" numeric(8, 2) NOT NULL,
	"cover_url" text,
	"cover_locale" text,
	"sources" text[] DEFAULT '{}' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manga_external_ids" ADD COLUMN "mangadex_id" text;--> statement-breakpoint
ALTER TABLE "manga_external_ids" ADD COLUMN "mangaupdates_id" bigint;--> statement-breakpoint
ALTER TABLE "manga_external_ids" ADD COLUMN "mangabaka_id" integer;--> statement-breakpoint
ALTER TABLE "manga_chapter_info" ADD CONSTRAINT "manga_chapter_info_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga_publication_info" ADD CONSTRAINT "manga_publication_info_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga_volume_info" ADD CONSTRAINT "manga_volume_info_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "manga_chapter_info_manga_number_unique" ON "manga_chapter_info" USING btree ("manga_id","number");--> statement-breakpoint
CREATE INDEX "manga_chapter_info_published_idx" ON "manga_chapter_info" USING btree ("published_at");--> statement-breakpoint
CREATE UNIQUE INDEX "manga_volume_info_manga_volume_unique" ON "manga_volume_info" USING btree ("manga_id","volume");