CREATE TABLE IF NOT EXISTS "artist_fact" (
	"artist_id" integer NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "artist_fact_pk" PRIMARY KEY("artist_id","kind","value"),
	CONSTRAINT "artist_fact_kind_check" CHECK ("artist_fact"."kind" IN ('occupation', 'genre', 'instrument', 'label', 'agency', 'award', 'alias'))
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "artist_member" (
	"group_id" integer NOT NULL,
	"member_id" integer NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "artist_member_pk" PRIMARY KEY("group_id","member_id"),
	CONSTRAINT "artist_member_distinct_check" CHECK ("artist_member"."group_id" <> "artist_member"."member_id")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "character_external_id" (
	"character_id" integer NOT NULL,
	"source" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "character_external_id_pk" PRIMARY KEY("character_id","source","value")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "character_fact" (
	"character_id" integer NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "character_fact_pk" PRIMARY KEY("character_id","kind","value"),
	CONSTRAINT "character_fact_kind_check" CHECK ("character_fact"."kind" IN ('occupation', 'affiliation', 'species', 'like', 'dislike', 'hobby', 'creator', 'first_appearance', 'alias'))
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "person_tmdb" (
	"staff_id" integer PRIMARY KEY NOT NULL,
	"tmdb_id" integer,
	"imdb_id" text,
	"birthday" text,
	"deathday" text,
	"birthplace" text,
	"gender" text,
	"aliases" text[],
	"homepage" text,
	"biography" text,
	"fetched_at" timestamp with time zone NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "producer_external_id" (
	"producer_id" integer NOT NULL,
	"source" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "producer_external_id_pk" PRIMARY KEY("producer_id","source","value")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "producer_fact" (
	"producer_id" integer NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "producer_fact_pk" PRIMARY KEY("producer_id","kind","value"),
	CONSTRAINT "producer_fact_kind_check" CHECK ("producer_fact"."kind" IN ('founder', 'parent', 'owner', 'alias'))
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "staff_external_id" (
	"staff_id" integer NOT NULL,
	"source" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "staff_external_id_pk" PRIMARY KEY("staff_id","source","value")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "staff_fact" (
	"staff_id" integer NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "staff_fact_pk" PRIMARY KEY("staff_id","kind","value"),
	CONSTRAINT "staff_fact_kind_check" CHECK ("staff_fact"."kind" IN ('occupation', 'education', 'agency', 'award', 'notable_work', 'hobby', 'alias'))
);--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "name_native" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "death_date" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "active_from" integer;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "active_to" integer;--> statement-breakpoint
ALTER TABLE "character" ADD COLUMN IF NOT EXISTS "hair_color" text;--> statement-breakpoint
ALTER TABLE "character" ADD COLUMN IF NOT EXISTS "eye_color" text;--> statement-breakpoint
ALTER TABLE "producer" ADD COLUMN IF NOT EXISTS "name_native" text;--> statement-breakpoint
ALTER TABLE "producer" ADD COLUMN IF NOT EXISTS "headquarters" text;--> statement-breakpoint
ALTER TABLE "producer" ADD COLUMN IF NOT EXISTS "publisher" text;--> statement-breakpoint
ALTER TABLE "producer" ADD COLUMN IF NOT EXISTS "demographic" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "name_native" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "death_date" text;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "active_from" integer;--> statement-breakpoint
ALTER TABLE "staff" ADD COLUMN IF NOT EXISTS "active_to" integer;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_fact" ADD CONSTRAINT "artist_fact_artist_id_artist_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artist"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_member" ADD CONSTRAINT "artist_member_group_id_artist_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."artist"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist_member" ADD CONSTRAINT "artist_member_member_id_artist_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."artist"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "character_external_id" ADD CONSTRAINT "character_external_id_character_id_character_mal_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."character"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "character_fact" ADD CONSTRAINT "character_fact_character_id_character_mal_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."character"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "person_tmdb" ADD CONSTRAINT "person_tmdb_staff_id_staff_mal_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "producer_external_id" ADD CONSTRAINT "producer_external_id_producer_id_producer_mal_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producer"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "producer_fact" ADD CONSTRAINT "producer_fact_producer_id_producer_mal_id_fk" FOREIGN KEY ("producer_id") REFERENCES "public"."producer"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "staff_external_id" ADD CONSTRAINT "staff_external_id_staff_id_staff_mal_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "staff_fact" ADD CONSTRAINT "staff_fact_staff_id_staff_mal_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("mal_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "artist_member_member_id_idx" ON "artist_member" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "character_external_id_source_value_idx" ON "character_external_id" USING btree ("source","value");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "person_tmdb_fetched_at_idx" ON "person_tmdb" USING btree ("fetched_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "producer_external_id_source_value_idx" ON "producer_external_id" USING btree ("source","value");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "staff_external_id_source_value_idx" ON "staff_external_id" USING btree ("source","value");