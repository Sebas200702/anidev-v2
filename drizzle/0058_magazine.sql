CREATE TABLE IF NOT EXISTS "magazine" (
	"mal_id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_native" text,
	"publisher" text,
	"demographic" text,
	"established" text,
	"about" text,
	"website" text,
	"country" text
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "magazine_external_id" (
	"magazine_id" integer NOT NULL,
	"source" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "magazine_external_id_pk" PRIMARY KEY("magazine_id","source","value")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "magazine_external_link" (
	"id" serial PRIMARY KEY NOT NULL,
	"magazine_id" integer NOT NULL,
	"site" text NOT NULL,
	"url" text NOT NULL,
	"type" text,
	"icon" text,
	"source" text
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "magazine_fact" (
	"magazine_id" integer NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "magazine_fact_pk" PRIMARY KEY("magazine_id","kind","value"),
	CONSTRAINT "magazine_fact_kind_check" CHECK ("magazine_fact"."kind" IN ('founder', 'parent', 'owner', 'alias'))
);--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "magazine_external_id" ADD CONSTRAINT "magazine_external_id_magazine_id_magazine_mal_id_fk" FOREIGN KEY ("magazine_id") REFERENCES "public"."magazine"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "magazine_external_link" ADD CONSTRAINT "magazine_external_link_magazine_id_magazine_mal_id_fk" FOREIGN KEY ("magazine_id") REFERENCES "public"."magazine"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "magazine_fact" ADD CONSTRAINT "magazine_fact_magazine_id_magazine_mal_id_fk" FOREIGN KEY ("magazine_id") REFERENCES "public"."magazine"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "magazine_name_fold_trgm_idx" ON "magazine" USING gin (search_fold("name") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "magazine_external_id_source_value_idx" ON "magazine_external_id" USING btree ("source","value");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "magazine_external_link_magazine_id_url_unique" ON "magazine_external_link" USING btree ("magazine_id","url");
