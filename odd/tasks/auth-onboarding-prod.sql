-- Production step of the sign-in and onboarding PR: migrations 0040 and 0041.
-- Adds four nullable columns to "profile" (instant, no rewrite) and records
-- both in the Drizzle ledger, only when 0039 is its latest entry. Run it
-- before the deploy; it is safe to run again.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f odd/tasks/auth-onboarding-prod.sql
SET lock_timeout = '5s';
ALTER TABLE "profile" ADD COLUMN IF NOT EXISTS "favorite_mangas" text, ADD COLUMN IF NOT EXISTS "favorite_music" text, ADD COLUMN IF NOT EXISTS "interests" text, ADD COLUMN IF NOT EXISTS "appearance" jsonb;
INSERT INTO drizzle.__drizzle_migrations (hash, created_at) SELECT v.hash, v.at FROM (VALUES ('27bcb9b19e8c2fadf1c390b3f147e9d656fb9253e620af01176caf378de6606a', 1797479744240), ('e1a8f1821e44806e568c56e180660f1ec21142b6b125deaac8d3b31c659c70a8', 1797481436531)) AS v(hash, at) WHERE (SELECT max(created_at) FROM drizzle.__drizzle_migrations) = 1797457210318;
SELECT (SELECT count(*) FROM information_schema.columns WHERE table_name = 'profile' AND column_name IN ('favorite_mangas', 'favorite_music', 'interests', 'appearance')) AS columns_ready, (SELECT max(created_at) FROM drizzle.__drizzle_migrations) AS ledger;
