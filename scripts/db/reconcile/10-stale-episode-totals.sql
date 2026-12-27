-- 10-stale-episode-totals.sql — stale anime.episodes on airing anime (spec:
-- the /calendar card printed "Episode 12 of 12" before episode 12 aired).
--   (a) 'Currently Airing' anime with no aired_to whose highest dated episode
--       number (coalesce(aired, '') <> '') is above anime.episodes ->
--       episodes = NULL. NULL and not the highest dated number: that is only
--       the schedule known so far, not the total.
--   (b) 59204 (Magic Knight Rayearth 2026): same contradiction, but its
--       aired_to is itself wrong (AniList lists it as airing with no total).
--       aired_to is not changed.
--   Report only: every other contradicted row. 63098 (Psyren) keeps its
--       total, which AniList confirms.
-- No episode row is changed. One transaction, idempotent (a second run changes
-- 0 rows), counts as NOTICEs. Fixture rows (ids 999000000..999999999) are
-- never touched. Run BEFORE 08 (see README). Run with ON_ERROR_STOP, capture
-- stderr.
\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE _contradicted ON COMMIT DROP AS
SELECT a.mal_id, a.status, a.aired_to
FROM anime a
JOIN (SELECT anime_id, max(number) AS last_dated FROM episode
      WHERE coalesce(aired, '') <> '' GROUP BY anime_id) d
  ON d.anime_id = a.mal_id
WHERE d.last_dated > a.episodes
  AND a.mal_id NOT BETWEEN 999000000 AND 999999999;

CREATE TEMP TABLE _stale ON COMMIT DROP AS
SELECT mal_id FROM _contradicted
WHERE status = 'Currently Airing'
  AND (aired_to IS NULL OR mal_id = 59204)
  AND mal_id <> 63098;

DO $$
DECLARE n bigint;
BEGIN
  UPDATE anime a SET episodes = NULL
  FROM _stale s WHERE a.mal_id = s.mal_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(a)+(b) stale totals of airing anime set to NULL = %', n;
END $$;

-- ============================================== reports (no change)
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT c.status, count(*) AS n,
      string_agg(c.mal_id::text, ', ' ORDER BY c.mal_id) AS ids
    FROM _contradicted c
    WHERE c.mal_id NOT IN (SELECT mal_id FROM _stale)
    GROUP BY c.status ORDER BY c.status
  LOOP
    RAISE NOTICE 'REPORT contradicted totals left alone, % = % (%)',
      r.status, r.n, r.ids;
  END LOOP;
END $$;

COMMIT;
