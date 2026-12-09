DROP INDEX "episode_source_unique";--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "provider" text NOT NULL;--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "server_name" text;--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "format" text NOT NULL;--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "quality" text;--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "audio" text NOT NULL;--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "headers" jsonb;--> statement-breakpoint
ALTER TABLE "episode_source" ADD COLUMN "priority" integer DEFAULT 100 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "episode_source_episode_provider_audio_unique" ON "episode_source" USING btree ("episode_id","provider","audio");