CREATE TABLE IF NOT EXISTS "magazine_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"magazine_id" integer NOT NULL,
	"media_type" text NOT NULL,
	"src" text NOT NULL,
	"size" text,
	"source" text,
	"priority" integer DEFAULT 100 NOT NULL,
	"license" text,
	"license_url" text,
	"author" text,
	"file_page_url" text
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "magazine_media" ADD CONSTRAINT "magazine_media_magazine_id_magazine_mal_id_fk" FOREIGN KEY ("magazine_id") REFERENCES "public"."magazine"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "magazine_media_magazine_id_type_priority_idx" ON "magazine_media" USING btree ("magazine_id","media_type","priority");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "magazine_media_entity_type_src_unique" ON "magazine_media" USING btree ("magazine_id","media_type","src");
