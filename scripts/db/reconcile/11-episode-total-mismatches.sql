-- 11-episode-total-mismatches.sql — hand-checked titles whose anime.episodes
-- and episode rows disagree. The id lists were compared with AniList and the
-- local rows on 2026-12-27; they are not a rule, do not generalize them.
--   (a) stored total wrong, AniList's total equals the row count: set it.
--       Guard: the title holds exactly that many episode rows.
--   (b) not yet aired, total 1 is a placeholder and AniList has none:
--       episodes = NULL. Guard: 'Not yet aired' and episodes = 1.
--   (c) total right, excess rows wrong (placeholders, duplicates, a sequel
--       film): rows numbered above the total are deleted. Guard: the stored
--       total is the listed one.
--   (d) 54440 holds the rows of the 2025 shorts (59369): all its rows are
--       deleted when the six air dates of rows 1-6 are all 59369's.
--   (c)/(d) rows referenced by watch_progress, episode_source or
--   episode_subtitle are SKIPPED and reported; episode_media cascades.
--   Report only: 2912, 9522, 28979, 35198, 36784, 59420 and every total still
--   passed by a dated episode.
-- One transaction, idempotent (a second run changes 0 rows), counts as
-- NOTICEs. Run after 06 and the episode refill, BEFORE 07 and 08 (see README).
-- Run with ON_ERROR_STOP, capture stderr.
\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE _total (mal_id int PRIMARY KEY, total int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _total VALUES
  (620, 13), (1188, 24), (1280, 6), (2572, 52), (4598, 156), (9865, 3),
  (23067, 52), (25045, 13), (32447, 12), (34966, 12), (37646, 12),
  (38162, 12), (38449, 12), (41340, 3), (44273, 50), (50663, 12),
  (56840, 24), (58996, 13), (61903, 2), (61035, 12);

-- ============================================== (a) wrong stored totals
DO $$
DECLARE n bigint;
BEGIN
  UPDATE anime a SET episodes = t.total FROM _total t
  WHERE a.mal_id = t.mal_id AND a.episodes IS DISTINCT FROM t.total
    AND (SELECT count(*) FROM episode e WHERE e.anime_id = a.mal_id)
      = t.total;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(a) totals set from AniList = %', n;
END $$;

-- ============================================== (b) placeholder totals
DO $$
DECLARE n bigint;
BEGIN
  UPDATE anime SET episodes = NULL
  WHERE mal_id IN (54440, 58934, 63476, 64374)
    AND status = 'Not yet aired' AND episodes = 1;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(b) placeholder totals of unaired anime set to NULL = %', n;
END $$;

-- ====================================== (c) + (d) wrong episode rows
CREATE TEMP TABLE _cut (mal_id int PRIMARY KEY, total int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _cut VALUES
  (63098, 10), (59787, 12), (53876, 162), (63140, 12), (56175, 1);

CREATE TEMP TABLE _wrong ON COMMIT DROP AS
SELECT e.id, e.anime_id, e.number
FROM episode e
JOIN _cut c ON c.mal_id = e.anime_id AND e.number > c.total
JOIN anime a ON a.mal_id = e.anime_id AND a.episodes = c.total
UNION ALL
SELECT e.id, e.anime_id, e.number
FROM episode e
WHERE e.anime_id = 54440
  AND (SELECT count(*) FROM episode s
       WHERE s.anime_id = 54440 AND s.number <= 6
         AND EXISTS (SELECT 1 FROM episode o WHERE o.anime_id = 59369
           AND left(o.aired, 10) = left(s.aired, 10))) = 6;

CREATE TEMP TABLE _referenced ON COMMIT DROP AS
SELECT w.id, w.anime_id, w.number FROM _wrong w
WHERE EXISTS (SELECT 1 FROM watch_progress p WHERE p.episode_id = w.id)
  OR EXISTS (SELECT 1 FROM episode_source s WHERE s.episode_id = w.id)
  OR EXISTS (SELECT 1 FROM episode_subtitle t WHERE t.episode_id = w.id);

DO $$
DECLARE n bigint; r record;
BEGIN
  SELECT count(*) INTO n FROM _referenced;
  RAISE NOTICE '(c)+(d) SKIPPED (referenced) = %', n;
  FOR r IN SELECT anime_id, number FROM _referenced ORDER BY 1, 2 LOOP
    RAISE NOTICE '(c)+(d) ... skipped anime % episode %', r.anime_id, r.number;
  END LOOP;
  DELETE FROM _wrong WHERE id IN (SELECT id FROM _referenced);
  SELECT count(*) INTO n FROM episode_media
  WHERE episode_id IN (SELECT id FROM _wrong);
  RAISE NOTICE '(c)+(d) cascading episode_media = %', n;
  SELECT count(*) INTO n FROM _wrong WHERE anime_id <> 54440;
  RAISE NOTICE '(c) episode rows above the total deleted = %', n;
  SELECT count(*) INTO n FROM _wrong WHERE anime_id = 54440;
  RAISE NOTICE '(d) 54440 episode rows deleted = %', n;
END $$;

DELETE FROM episode WHERE id IN (SELECT id FROM _wrong);

-- ============================================== reports (no change)
DO $$
DECLARE r record;
BEGIN
  RAISE NOTICE 'REPORT left for a manual look: 2912, 9522, 28979, 35198, 36784, 59420';
  FOR r IN
    SELECT a.status, count(*) AS n,
      string_agg(a.mal_id::text, ', ' ORDER BY a.mal_id) AS ids
    FROM anime a
    WHERE a.mal_id NOT BETWEEN 999000000 AND 999999999
      AND (SELECT max(e.number) FROM episode e WHERE e.anime_id = a.mal_id
        AND coalesce(e.aired, '') <> '') > a.episodes
    GROUP BY a.status ORDER BY a.status
  LOOP
    RAISE NOTICE 'REPORT still contradicted, % = % (%)', r.status, r.n, r.ids;
  END LOOP;
END $$;

COMMIT;
