ALTER TABLE "scene_frame" ADD COLUMN IF NOT EXISTS "segment" text;
--> statement-breakpoint
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'scene_frame_segment_chk') THEN
		ALTER TABLE "scene_frame" ADD CONSTRAINT "scene_frame_segment_chk" CHECK ("scene_frame"."segment" in ('op', 'ed'));
	END IF;
END $$;
