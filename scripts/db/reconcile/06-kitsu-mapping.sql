-- 06-kitsu-mapping.sql — repair wrong Kitsu / TVDB ids (spec S4 + S5,
-- odd/tasks/kitsu-mapping-repair.md).
-- The scraper used to store the first title-search hit as kitsu_id / tvdb_id,
-- so unrelated anime share ids and carry each other's episodes. This script
-- re-keys the ids from the MAL-keyed staging table ingest.anime_mapping_reference
-- (filled by the scraper loader: `bun run mapping:load-reference`) and drops
-- the episodes the wrong ids brought in.
--   kitsu_id: anime in the reference -> the reference value (may be NULL);
--             anime absent from it -> kept only when no other anime holds the
--             same effective kitsu_id (reference value for referenced anime,
--             current value for absent ones), else NULL.
--   tvdb_id : reference value when present; else kept only when the row's
--             kitsu_id did not change, else NULL. A tvdb_id is never nulled
--             just for being shared (seasons of one franchise share it).
--   Episodes: for anime whose kitsu_id changed from a non-NULL value (the
--             wrong id is what brought the episodes), episode rows are
--             deleted (children cascade); anime_media source='tvdb' rows go
--             when the tvdb_id changed from a non-NULL value. Only the rows
--             changed in THIS run are used, so a second run (and a refill
--             done after the first one) is never touched again.
--   Guard   : if watch_progress rows would cascade away the script aborts
--             unless the session sets  anidev.allow_progress_loss = 'on'
--             (e.g. PGOPTIONS='-c anidev.allow_progress_loss=on').
-- One transaction, idempotent (a second run changes 0 rows), per-step counts
-- as NOTICEs. Fixture rows (ids 999000000..999999999) are never touched.
-- Requires ingest.anime_mapping_reference (non-empty); aborts with a clear
-- error otherwise. Run 01..05 first. Run with ON_ERROR_STOP, capture stderr.
\set ON_ERROR_STOP on
BEGIN;

CREATE SCHEMA IF NOT EXISTS ingest;
CREATE TABLE IF NOT EXISTS ingest.kitsu_repair_changed (
  anime_id int PRIMARY KEY,
  old_kitsu int,
  new_kitsu int,
  old_tvdb int,
  new_tvdb int,
  changed_at timestamptz DEFAULT now()
);

-- ============================================== prerequisite
DO $$
DECLARE n bigint;
BEGIN
  IF to_regclass('ingest.anime_mapping_reference') IS NULL THEN
    RAISE EXCEPTION 'ingest.anime_mapping_reference is missing: run the scraper loader (bun run mapping:load-reference) first';
  END IF;
  EXECUTE 'SELECT count(*) FROM ingest.anime_mapping_reference' INTO n;
  IF n = 0 THEN
    RAISE EXCEPTION 'ingest.anime_mapping_reference is empty: run the scraper loader (bun run mapping:load-reference) first';
  END IF;
  RAISE NOTICE 'reference rows = %', n;
END $$;

-- ============================================== S4: compute new ids
-- eff = effective kitsu_id used to decide "shared": reference value when the
-- anime is in the reference, else its current value.
CREATE TEMP TABLE _eff ON COMMIT DROP AS
SELECT e.anime_id,
       (r.mal_id IS NOT NULL) AS in_ref,
       CASE WHEN r.mal_id IS NOT NULL THEN r.kitsu_id ELSE e.kitsu_id END AS eff
FROM anime_external_ids e
LEFT JOIN ingest.anime_mapping_reference r ON r.mal_id = e.anime_id
WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999;
CREATE INDEX ON _eff (eff);
ANALYZE _eff;

CREATE TEMP TABLE _new ON COMMIT DROP AS
SELECT e.anime_id,
       e.kitsu_id AS old_kitsu,
       e.tvdb_id AS old_tvdb,
       k.new_kitsu,
       CASE
         WHEN r.tvdb_id IS NOT NULL THEN r.tvdb_id
         WHEN k.new_kitsu IS NOT DISTINCT FROM e.kitsu_id THEN e.tvdb_id
         ELSE NULL
       END AS new_tvdb,
       k.in_ref
FROM anime_external_ids e
JOIN (
  SELECT f.anime_id, f.in_ref,
         CASE
           WHEN f.in_ref THEN f.eff
           WHEN f.eff IS NOT NULL AND NOT EXISTS (
             SELECT 1 FROM _eff o
             WHERE o.eff = f.eff AND o.anime_id <> f.anime_id) THEN f.eff
           ELSE NULL
         END AS new_kitsu
  FROM _eff f) k ON k.anime_id = e.anime_id
LEFT JOIN ingest.anime_mapping_reference r ON r.mal_id = e.anime_id;

CREATE TEMP TABLE _changed ON COMMIT DROP AS
SELECT * FROM _new
WHERE new_kitsu IS DISTINCT FROM old_kitsu
   OR new_tvdb IS DISTINCT FROM old_tvdb;
ANALYZE _changed;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _new;
  RAISE NOTICE 'S4 anime_external_ids rows in scope = %', n;
  SELECT count(*) INTO n FROM _new WHERE in_ref;
  RAISE NOTICE 'S4 ... in the reference = %', n;
  SELECT count(*) INTO n FROM _changed;
  RAISE NOTICE 'S4 rows changed = %', n;
  SELECT count(*) INTO n FROM _changed WHERE new_kitsu IS DISTINCT FROM old_kitsu;
  RAISE NOTICE 'S4 ... kitsu_id changed = %', n;
  SELECT count(*) INTO n FROM _changed
  WHERE new_kitsu IS DISTINCT FROM old_kitsu AND new_kitsu IS NULL;
  RAISE NOTICE 'S4 ... kitsu_id set to NULL = %', n;
  SELECT count(*) INTO n FROM _changed
  WHERE new_kitsu IS DISTINCT FROM old_kitsu AND old_kitsu IS NOT NULL
    AND new_kitsu IS NOT NULL;
  RAISE NOTICE 'S4 ... kitsu_id replaced by another id = %', n;
  SELECT count(*) INTO n FROM _changed WHERE new_tvdb IS DISTINCT FROM old_tvdb;
  RAISE NOTICE 'S4 ... tvdb_id changed = %', n;
  SELECT count(*) INTO n FROM _changed
  WHERE new_tvdb IS DISTINCT FROM old_tvdb AND new_tvdb IS NULL;
  RAISE NOTICE 'S4 ... tvdb_id set to NULL = %', n;
END $$;

-- Log only real changes of this run; keep the first old_* of an anime that is
-- changed again by a later run.
INSERT INTO ingest.kitsu_repair_changed
  (anime_id, old_kitsu, new_kitsu, old_tvdb, new_tvdb)
SELECT anime_id, old_kitsu, new_kitsu, old_tvdb, new_tvdb FROM _changed
ON CONFLICT (anime_id) DO UPDATE
  SET new_kitsu = EXCLUDED.new_kitsu,
      new_tvdb = EXCLUDED.new_tvdb,
      changed_at = now();

-- ============================================== S5: guard + episodes
CREATE TEMP TABLE _ep_anime ON COMMIT DROP AS
SELECT anime_id FROM _changed
WHERE old_kitsu IS NOT NULL AND new_kitsu IS DISTINCT FROM old_kitsu;
CREATE TEMP TABLE _tvdb_anime ON COMMIT DROP AS
SELECT anime_id FROM _changed
WHERE old_tvdb IS NOT NULL AND new_tvdb IS DISTINCT FROM old_tvdb;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM watch_progress w
  WHERE w.anime_id IN (SELECT anime_id FROM _ep_anime);
  RAISE NOTICE 'S5 watch_progress rows affected = %', n;
  IF n > 0 AND coalesce(current_setting('anidev.allow_progress_loss', true), '')
       <> 'on' THEN
    RAISE EXCEPTION 'S5 would delete % watch_progress rows; set anidev.allow_progress_loss = on to accept the loss', n;
  END IF;
  SELECT count(*) INTO n FROM _ep_anime;
  RAISE NOTICE 'S5 anime whose episodes are dropped = %', n;
  SELECT count(*) INTO n FROM episode
  WHERE anime_id IN (SELECT anime_id FROM _ep_anime);
  RAISE NOTICE 'S5 episode rows to delete = %', n;
  SELECT count(*) INTO n FROM episode_media
  WHERE episode_id IN (SELECT id FROM episode
    WHERE anime_id IN (SELECT anime_id FROM _ep_anime));
  RAISE NOTICE 'S5 ... cascading episode_media = %', n;
  SELECT count(*) INTO n FROM episode_source
  WHERE episode_id IN (SELECT id FROM episode
    WHERE anime_id IN (SELECT anime_id FROM _ep_anime));
  RAISE NOTICE 'S5 ... cascading episode_source = %', n;
  SELECT count(*) INTO n FROM episode_subtitle
  WHERE episode_id IN (SELECT id FROM episode
    WHERE anime_id IN (SELECT anime_id FROM _ep_anime));
  RAISE NOTICE 'S5 ... cascading episode_subtitle = %', n;
  SELECT count(*) INTO n FROM anime_media
  WHERE source = 'tvdb' AND anime_id IN (SELECT anime_id FROM _tvdb_anime);
  RAISE NOTICE 'S5 anime_media source=tvdb rows to delete = %', n;
END $$;

DELETE FROM episode WHERE anime_id IN (SELECT anime_id FROM _ep_anime);
DELETE FROM anime_media
WHERE source = 'tvdb' AND anime_id IN (SELECT anime_id FROM _tvdb_anime);

-- ============================================== apply the ids
UPDATE anime_external_ids e
SET kitsu_id = c.new_kitsu, tvdb_id = c.new_tvdb, updated_at = now()
FROM _changed c
WHERE c.anime_id = e.anime_id;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM (
    SELECT kitsu_id FROM anime_external_ids
    WHERE kitsu_id IS NOT NULL
      AND anime_id NOT BETWEEN 999000000 AND 999999999
    GROUP BY kitsu_id HAVING count(*) > 1) g;
  RAISE NOTICE 'after: kitsu_id groups still shared = %', n;
  SELECT count(*) INTO n FROM (
    SELECT tvdb_id FROM anime_external_ids
    WHERE tvdb_id IS NOT NULL
      AND anime_id NOT BETWEEN 999000000 AND 999999999
    GROUP BY tvdb_id HAVING count(*) > 1) g;
  RAISE NOTICE 'after: tvdb_id groups still shared = %', n;
END $$;

COMMIT;
