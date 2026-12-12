CREATE TABLE "manga_chapter" (
	"id" serial PRIMARY KEY NOT NULL,
	"manga_id" integer NOT NULL,
	"language" text NOT NULL,
	"number" numeric(8, 2) NOT NULL,
	"title" text
);
--> statement-breakpoint
CREATE TABLE "manga_chapter_source" (
	"id" serial PRIMARY KEY NOT NULL,
	"chapter_id" integer NOT NULL,
	"provider" text NOT NULL,
	"ref" text NOT NULL,
	"page_count" integer,
	"group_name" text,
	"priority" integer DEFAULT 100 NOT NULL,
	"scraped_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manga_chapter" ADD CONSTRAINT "manga_chapter_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga_chapter_source" ADD CONSTRAINT "manga_chapter_source_chapter_id_manga_chapter_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."manga_chapter"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "manga_chapter_manga_language_number_unique" ON "manga_chapter" USING btree ("manga_id","language","number");--> statement-breakpoint
CREATE UNIQUE INDEX "manga_chapter_source_chapter_provider_unique" ON "manga_chapter_source" USING btree ("chapter_id","provider");