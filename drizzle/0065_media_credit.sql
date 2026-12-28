ALTER TABLE "artist_media" ADD COLUMN IF NOT EXISTS "license" text;--> statement-breakpoint
ALTER TABLE "artist_media" ADD COLUMN IF NOT EXISTS "license_url" text;--> statement-breakpoint
ALTER TABLE "artist_media" ADD COLUMN IF NOT EXISTS "author" text;--> statement-breakpoint
ALTER TABLE "artist_media" ADD COLUMN IF NOT EXISTS "file_page_url" text;--> statement-breakpoint
ALTER TABLE "staff_media" ADD COLUMN IF NOT EXISTS "license" text;--> statement-breakpoint
ALTER TABLE "staff_media" ADD COLUMN IF NOT EXISTS "license_url" text;--> statement-breakpoint
ALTER TABLE "staff_media" ADD COLUMN IF NOT EXISTS "author" text;--> statement-breakpoint
ALTER TABLE "staff_media" ADD COLUMN IF NOT EXISTS "file_page_url" text;