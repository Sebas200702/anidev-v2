ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "merged_into" integer;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist" ADD CONSTRAINT "artist_merged_into_artist_id_fk" FOREIGN KEY ("merged_into") REFERENCES "public"."artist"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "artist" ADD CONSTRAINT "artist_merged_into_differs" CHECK ("artist"."merged_into" <> "artist"."id");
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "artist_merged_into_idx" ON "artist" USING btree ("merged_into") WHERE "artist"."merged_into" IS NOT NULL;
