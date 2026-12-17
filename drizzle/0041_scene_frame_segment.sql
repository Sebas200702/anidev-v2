ALTER TABLE "scene_frame" ADD COLUMN "segment" text;--> statement-breakpoint
ALTER TABLE "scene_frame" ADD CONSTRAINT "scene_frame_segment_chk" CHECK ("scene_frame"."segment" in ('op', 'ed'));