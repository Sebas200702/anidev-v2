CREATE TABLE IF NOT EXISTS "scene_coverage" (
	"anime_id" integer NOT NULL,
	"episode" integer NOT NULL,
	"covered" int4multirange NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scene_coverage_anime_id_episode_pk" PRIMARY KEY("anime_id","episode")
);
