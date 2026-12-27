ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "about" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN IF NOT EXISTS "about_url" text;