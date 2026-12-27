ALTER TABLE "artist_fact" ADD COLUMN IF NOT EXISTS "details" jsonb;--> statement-breakpoint
ALTER TABLE "staff_fact" ADD COLUMN IF NOT EXISTS "details" jsonb;