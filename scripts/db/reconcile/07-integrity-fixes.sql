-- 07-integrity-fixes.sql — deterministic integrity fixes (spec S8,
-- odd/tasks/kitsu-mapping-repair.md).
--   (a) aired_to < aired_from by <= 31 days (month-precision dates) ->
--       aired_to = aired_from. Larger gaps are only reported.
--   (b) year differing from the year of aired_from by more than 1 -> year is
--       set from aired_from (UTC).
--   (c) episode rows with number > anime.episodes on anime whose status is
--       'Finished Airing' and episodes > 0 are deleted (covers movies with
--       episodes = 1; children episode_media cascade). Rows referenced by
--       watch_progress, episode_source or episode_subtitle are SKIPPED and
--       reported (never lose user progress or real sources).
--   Report only: remaining aired_to < aired_from gaps > 31 days, and movies
--   (type 'Movie') still holding more than one episode.
-- One transaction, idempotent (a second run changes 0 rows), per-step counts
-- as NOTICEs. Fixture rows (ids 999000000..999999999) are never touched.
-- Run after 01..06 and after the episode refill (S6). Run with
-- ON_ERROR_STOP, capture stderr.
\set ON_ERROR_STOP on
BEGIN;

-- ============================================== (a) aired_to < aired_from
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM anime
  WHERE aired_to < aired_from
    AND aired_from - aired_to <= interval '31 days'
    AND mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE '(a) aired_to < aired_from by <= 31 days (fixing) = %', n;
END $$;

UPDATE anime SET aired_to = aired_from
WHERE aired_to < aired_from
  AND aired_from - aired_to <= interval '31 days'
  AND mal_id NOT BETWEEN 999000000 AND 999999999;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM anime
  WHERE aired_to < aired_from
    AND mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE '(a) REPORT remaining aired_to < aired_from gaps (> 31 days, untouched) = %', n;
END $$;

-- ============================================== (b) year vs aired_from
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM anime
  WHERE year IS NOT NULL AND aired_from IS NOT NULL
    AND abs(year - extract(year FROM aired_from AT TIME ZONE 'UTC')::int) > 1
    AND mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE '(b) year differs from aired_from year by > 1 (fixing) = %', n;
END $$;

UPDATE anime
SET year = extract(year FROM aired_from AT TIME ZONE 'UTC')::int
WHERE year IS NOT NULL AND aired_from IS NOT NULL
  AND abs(year - extract(year FROM aired_from AT TIME ZONE 'UTC')::int) > 1
  AND mal_id NOT BETWEEN 999000000 AND 999999999;

-- ============================================== (c) excess episodes
CREATE TEMP TABLE _excess ON COMMIT DROP AS
SELECT e.id, e.anime_id,
       EXISTS (SELECT 1 FROM watch_progress w WHERE w.episode_id = e.id)
         AS has_progress,
       EXISTS (SELECT 1 FROM episode_source s WHERE s.episode_id = e.id)
         AS has_source,
       EXISTS (SELECT 1 FROM episode_subtitle t WHERE t.episode_id = e.id)
         AS has_subtitle
FROM episode e
JOIN anime a ON a.mal_id = e.anime_id
WHERE a.status = 'Finished Airing'
  AND a.episodes > 0
  AND e.number > a.episodes
  AND a.mal_id NOT BETWEEN 999000000 AND 999999999;
CREATE INDEX ON _excess (id);
ANALYZE _excess;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _excess;
  RAISE NOTICE '(c) excess episodes (number > episodes, finished, episodes > 0) = %', n;
  SELECT count(DISTINCT anime_id) INTO n FROM _excess;
  RAISE NOTICE '(c) ... anime affected = %', n;
  SELECT count(*) INTO n FROM _excess
  WHERE has_progress OR has_source OR has_subtitle;
  RAISE NOTICE '(c) SKIPPED (referenced) = %', n;
  SELECT count(*) INTO n FROM _excess WHERE has_progress;
  RAISE NOTICE '(c) ... skipped with watch_progress = %', n;
  SELECT count(*) INTO n FROM _excess WHERE has_source;
  RAISE NOTICE '(c) ... skipped with episode_source = %', n;
  SELECT count(*) INTO n FROM _excess WHERE has_subtitle;
  RAISE NOTICE '(c) ... skipped with episode_subtitle = %', n;
  SELECT count(*) INTO n FROM _excess
  WHERE NOT (has_progress OR has_source OR has_subtitle);
  RAISE NOTICE '(c) episode rows to delete = %', n;
  SELECT count(*) INTO n FROM episode_media m
  WHERE m.episode_id IN (SELECT id FROM _excess
    WHERE NOT (has_progress OR has_source OR has_subtitle));
  RAISE NOTICE '(c) ... cascading episode_media = %', n;
END $$;

DELETE FROM episode
WHERE id IN (SELECT id FROM _excess
  WHERE NOT (has_progress OR has_source OR has_subtitle));

-- ============================================== reports (no change)
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM (
    SELECT a.mal_id FROM anime a
    JOIN episode e ON e.anime_id = a.mal_id
    WHERE a.type = 'Movie'
      AND a.mal_id NOT BETWEEN 999000000 AND 999999999
    GROUP BY a.mal_id HAVING count(*) > 1) g;
  RAISE NOTICE 'REPORT movies still with > 1 episode (untouched) = %', n;
  SELECT count(*) INTO n FROM episode e
  JOIN anime a ON a.mal_id = e.anime_id
  WHERE a.status = 'Finished Airing' AND a.episodes > 0
    AND e.number > a.episodes
    AND a.mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE 'REPORT excess episodes remaining (skipped, referenced) = %', n;
END $$;

COMMIT;
