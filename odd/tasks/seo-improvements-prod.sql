-- SEO improvements: `character.is_safe` stored parental floor (production).
-- Same statements as drizzle/0037_blushing_alex_wilder.sql (local migration).
-- Production has no migration command: run this file by hand, in three steps
-- (A, B, C), with `psql -v ON_ERROR_STOP=1 -f odd/tasks/seo-improvements-prod.sql`
-- (no --single-transaction: step A opens its own, B must autocommit per batch,
-- C is CONCURRENTLY and cannot run inside a transaction).
--
-- Prerequisite: drizzle 0033 (+ 0034) already applied in production, i.e.
-- anime.is_adult and manga.is_adult exist and are trigger-maintained.
--
-- Deploy order: run A, B, C FIRST, then deploy the app version whose sitemap
-- reads `character.is_safe` (the old app keeps working with the column
-- present). The old sitemap still uses the legacy floor query meanwhile.
--
-- Order inside this file matters: triggers (A) exist BEFORE the backfill (B),
-- so a scraper write that lands while B runs is handled by the triggers and
-- nothing is missed; the partial index (C) is built after B. The file is
-- re-runnable: column/functions/index use IF NOT EXISTS / OR REPLACE and the
-- triggers are dropped before they are created.
--
-- Measured on the local prod snapshot (290,843 characters, 19,679 hidden):
-- the whole file runs in ~40 s (step B 15 batches + the sanity check dominate;
-- A and C take a few seconds each).
-- Step B rewrites ~19.7k character rows (dead tuples): autovacuum cleans them;
-- run the VACUUM at the end so index-only scans keep Heap Fetches at 0.
-- `lock_timeout = '3s'` makes step A fail fast instead of queueing behind a
-- long scraper transaction; just retry.

-- === Step A: column, functions, triggers ======================================
SET lock_timeout = '3s';
BEGIN;
-- character.is_safe: stored parental floor of a character, kept correct by the
-- database (same approach as 0033/0034 for anime/manga/music).
--
-- Definition (identical to `safeCharacterIdSql` in @people/repositories/shared):
--   is_safe = the character has at least one non-adult anime or manga
--             appearance, OR it has no appearance at all.
--   i.e. is_safe = false only when it has appearances and every one of them is
--   an adult work (anime.is_adult / manga.is_adult).
-- The provisional `Personaje <id>` name rule is NOT part of the flag: callers
-- (sitemap) add it, and the partial index below includes it.
ALTER TABLE "character" ADD COLUMN IF NOT EXISTS "is_safe" boolean DEFAULT true NOT NULL;

CREATE OR REPLACE FUNCTION character_safe_value(p_id integer) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
      SELECT 1 FROM anime_character ac
      JOIN anime a ON a.mal_id = ac.anime_id
      WHERE ac.character_id = p_id AND NOT a.is_adult)
    OR EXISTS (
      SELECT 1 FROM manga_character mc
      JOIN manga m ON m.mal_id = mc.manga_id
      WHERE mc.character_id = p_id AND NOT m.is_adult)
    OR (NOT EXISTS (SELECT 1 FROM anime_character WHERE character_id = p_id)
      AND NOT EXISTS (SELECT 1 FROM manga_character WHERE character_id = p_id))
$$;

-- Locks the characters in id order, then rewrites only real changes. plpgsql
-- (a fresh snapshot per statement) so a waiter recomputes from committed data.
CREATE OR REPLACE FUNCTION character_refresh_safe(p_ids integer[]) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "character" WHERE mal_id = ANY (p_ids) ORDER BY mal_id FOR UPDATE;
  UPDATE "character" c SET is_safe = v.safe
  FROM (
    SELECT x.mal_id, character_safe_value(x.mal_id) AS safe
    FROM "character" x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE c.mal_id = v.mal_id AND c.is_safe IS DISTINCT FROM v.safe;
END
$$;

-- anime_character: link added / removed / repointed. The insert and update
-- triggers share-lock the parent anime first, so a concurrent is_adult flip
-- of it waits, then propagates to the (now committed) link (see 0034).
CREATE OR REPLACE FUNCTION anime_character_ins() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM anime
    WHERE mal_id IN (SELECT anime_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM new_rows));
  RETURN NULL;
END
$$;
CREATE OR REPLACE FUNCTION anime_character_del() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM old_rows));
  RETURN NULL;
END
$$;
CREATE OR REPLACE FUNCTION anime_character_upd() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM anime
    WHERE mal_id IN (SELECT anime_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM character_refresh_safe(ARRAY(
    SELECT character_id FROM old_rows UNION SELECT character_id FROM new_rows));
  RETURN NULL;
END
$$;

CREATE OR REPLACE FUNCTION manga_character_ins() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM manga
    WHERE mal_id IN (SELECT manga_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM new_rows));
  RETURN NULL;
END
$$;
CREATE OR REPLACE FUNCTION manga_character_del() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM old_rows));
  RETURN NULL;
END
$$;
CREATE OR REPLACE FUNCTION manga_character_upd() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM manga
    WHERE mal_id IN (SELECT manga_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM character_refresh_safe(ARRAY(
    SELECT character_id FROM old_rows UNION SELECT character_id FROM new_rows));
  RETURN NULL;
END
$$;

DROP TRIGGER IF EXISTS anime_character_ins ON anime_character;
DROP TRIGGER IF EXISTS anime_character_del ON anime_character;
DROP TRIGGER IF EXISTS anime_character_upd ON anime_character;
DROP TRIGGER IF EXISTS manga_character_ins ON manga_character;
DROP TRIGGER IF EXISTS manga_character_del ON manga_character;
DROP TRIGGER IF EXISTS manga_character_upd ON manga_character;
CREATE TRIGGER anime_character_ins AFTER INSERT ON anime_character
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_character_ins();
CREATE TRIGGER anime_character_del AFTER DELETE ON anime_character
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_character_del();
CREATE TRIGGER anime_character_upd AFTER UPDATE ON anime_character
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_character_upd();
CREATE TRIGGER manga_character_ins AFTER INSERT ON manga_character
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_character_ins();
CREATE TRIGGER manga_character_del AFTER DELETE ON manga_character
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_character_del();
CREATE TRIGGER manga_character_upd AFTER UPDATE ON manga_character
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_character_upd();

-- anime.is_adult / manga.is_adult flipped -> linked characters. Not `UPDATE OF
-- is_adult`: anime.is_adult is rewritten by a BEFORE trigger on `rating`, which
-- a column-specific trigger does not see.
CREATE OR REPLACE FUNCTION anime_propagate_to_character() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(
    ARRAY(SELECT character_id FROM anime_character WHERE anime_id = NEW.mal_id));
  RETURN NULL;
END
$$;
CREATE OR REPLACE FUNCTION manga_propagate_to_character() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(
    ARRAY(SELECT character_id FROM manga_character WHERE manga_id = NEW.mal_id));
  RETURN NULL;
END
$$;
DROP TRIGGER IF EXISTS anime_propagate_to_character ON anime;
DROP TRIGGER IF EXISTS manga_propagate_to_character ON manga;
CREATE TRIGGER anime_propagate_to_character AFTER UPDATE ON anime
  FOR EACH ROW WHEN (OLD.is_adult IS DISTINCT FROM NEW.is_adult)
  EXECUTE FUNCTION anime_propagate_to_character();
CREATE TRIGGER manga_propagate_to_character AFTER UPDATE ON manga
  FOR EACH ROW WHEN (OLD.is_adult IS DISTINCT FROM NEW.is_adult)
  EXECUTE FUNCTION manga_propagate_to_character();

-- TRUNCATE fires no transition-table trigger: refresh everything --------------
CREATE OR REPLACE FUNCTION character_link_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(ARRAY(SELECT mal_id FROM "character"));
  RETURN NULL;
END
$$;
DROP TRIGGER IF EXISTS anime_character_truncate ON anime_character;
DROP TRIGGER IF EXISTS manga_character_truncate ON manga_character;
CREATE TRIGGER anime_character_truncate AFTER TRUNCATE ON anime_character
  FOR EACH STATEMENT EXECUTE FUNCTION character_link_truncate();
CREATE TRIGGER manga_character_truncate AFTER TRUNCATE ON manga_character
  FOR EACH STATEMENT EXECUTE FUNCTION character_link_truncate();

COMMIT;

-- === Step B: batched backfill (autocommit, ~19k rows scanned per batch) =======
-- Each batch recomputes with `character_refresh_safe` (lock the rows, then
-- recompute from committed data, both directions), the same routine the
-- triggers use: a scraper link committed while the batch runs can never be
-- overwritten by a stale decision. Re-running step B repairs any row.
-- Batches are rank-based (ntile) because character ids are sparse (MAL ids
-- plus 1.0e9+ internal ids).
SET lock_timeout = '0';
SELECT format(
  'SELECT character_refresh_safe(ARRAY(SELECT mal_id FROM "character" WHERE mal_id BETWEEN %s AND %s));',
  min(mal_id), max(mal_id))
FROM (SELECT mal_id, ntile(15) OVER (ORDER BY mal_id) AS batch FROM "character") t
GROUP BY batch ORDER BY batch
\gexec

-- Sanity: must return 0 (rows whose stored flag differs from the definition).
SELECT count(*) AS stale_rows FROM "character" WHERE is_safe IS DISTINCT FROM character_safe_value(mal_id);

-- === Step C: index (outside a transaction: CONCURRENTLY) =======================
CREATE INDEX CONCURRENTLY IF NOT EXISTS "character_safe_mal_id_idx" ON "character" USING btree ("mal_id") WHERE "character"."is_safe" AND "character"."name" NOT LIKE 'Personaje %';
ANALYZE "character";
VACUUM (ANALYZE) "character";

-- === Rollback (run only to undo; the legacy sitemap floor needs none of it) ===
-- Deploy the previous app version first (it does not read the column), then:
--
-- SET lock_timeout = '3s';
-- DROP INDEX CONCURRENTLY IF EXISTS character_safe_mal_id_idx;
-- BEGIN;
-- DROP TRIGGER IF EXISTS anime_character_ins ON anime_character;
-- DROP TRIGGER IF EXISTS anime_character_del ON anime_character;
-- DROP TRIGGER IF EXISTS anime_character_upd ON anime_character;
-- DROP TRIGGER IF EXISTS anime_character_truncate ON anime_character;
-- DROP TRIGGER IF EXISTS manga_character_ins ON manga_character;
-- DROP TRIGGER IF EXISTS manga_character_del ON manga_character;
-- DROP TRIGGER IF EXISTS manga_character_upd ON manga_character;
-- DROP TRIGGER IF EXISTS manga_character_truncate ON manga_character;
-- DROP TRIGGER IF EXISTS anime_propagate_to_character ON anime;
-- DROP TRIGGER IF EXISTS manga_propagate_to_character ON manga;
-- DROP FUNCTION IF EXISTS anime_character_ins(), anime_character_del(), anime_character_upd(),
--   manga_character_ins(), manga_character_del(), manga_character_upd(),
--   character_link_truncate(), anime_propagate_to_character(), manga_propagate_to_character(),
--   character_refresh_safe(integer[]), character_safe_value(integer);
-- ALTER TABLE "character" DROP COLUMN IF EXISTS is_safe;
-- COMMIT;
