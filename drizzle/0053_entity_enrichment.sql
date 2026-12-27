CREATE TABLE IF NOT EXISTS "artist_external_link" (
	"id" serial PRIMARY KEY NOT NULL,
	"artist_id" integer NOT NULL,
	"site" text NOT NULL,
	"url" text NOT NULL,
	"type" text,
	"icon" text,
	"source" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "producer_external_link" (
	"id" serial PRIMARY KEY NOT NULL,
	"producer_id" integer NOT NULL,
	"site" text NOT NULL,
	"url" text NOT NULL,
	"type" text,
	"icon" text,
	"source" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "staff_external_link" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_id" integer NOT NULL,
	"site" text NOT NULL,
	"url" text NOT NULL,
	"type" text,
	"icon" text,
	"source" text
);
--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "kind" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "country" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "birthday" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "formed_date" date;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "formed_precision" text;--> statement-breakpoint
ALTER TABLE "character" ADD COLUMN IF NOT EXISTS "birthday" text;--> statement-breakpoint
ALTER TABLE "producer" ADD COLUMN IF NOT EXISTS "website" text;--> statement-breakpoint
ALTER TABLE "producer" ADD COLUMN IF NOT EXISTS "country" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "birthplace" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "blood_type" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "height" integer;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_external_link" ADD CONSTRAINT "artist_external_link_artist_id_artist_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artist"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "producer_external_link" ADD CONSTRAINT "producer_external_link_producer_id_producer_mal_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producer"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "staff_external_link" ADD CONSTRAINT "staff_external_link_staff_id_staff_mal_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "artist_external_link_artist_id_url_unique" ON "artist_external_link" USING btree ("artist_id","url");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "producer_external_link_producer_id_url_unique" ON "producer_external_link" USING btree ("producer_id","url");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "staff_external_link_staff_id_url_unique" ON "staff_external_link" USING btree ("staff_id","url");