-- T4 / S5: precomputed adult/safe/popularity columns (production).
-- Same statements as drizzle/0033_smooth_fixer.sql. Production has no migration
-- command: run this file by hand with psql, in three steps (A, B, C).
--
-- Run in a low-traffic window. Order matters: the triggers (A) exist BEFORE the
-- backfill (B), so a scraper write that lands while B runs is still handled by
-- the triggers and nothing is missed. Everything is idempotent-ish: columns use
-- IF NOT EXISTS, the backfill only touches rows whose value differs, but the
-- functions/triggers are plain CREATE: to re-run step A, drop its functions and
-- triggers first (see Rollback). `lock_timeout = '3s'` makes step A fail fast
-- instead of queueing behind a long scraper transaction; just retry.
--
-- Measured on the local prod snapshot (31,362 anime / 87,120 manga / 26,777
-- music): step A < 1 s; step B ~ 11 s in total (music 2.9 s, anime 1.9 s, manga
-- 5.9 s, including row rewrites); step C a few seconds. Expect the same order of
-- magnitude on the VPS. Step B rewrites ~1.7k anime, ~26.8k manga and most music
-- rows (dead tuples): autovacuum cleans them; `VACUUM (ANALYZE) anime, manga,
-- music;` afterwards keeps index-only scans fast.
-- Rollback: DROP TRIGGER ... / DROP FUNCTION ... / DROP COLUMN (see end of file).
--
-- Deploy order: run A, B, C first, then deploy the app version that reads the
-- columns (the old app keeps working with the columns present).

-- === Step A: columns, functions, triggers (psql --single-transaction) ===========
SET lock_timeout = '3s';
ALTER TABLE "anime" ADD COLUMN IF NOT EXISTS "is_adult" boolean DEFAULT false NOT NULL;
ALTER TABLE "manga" ADD COLUMN IF NOT EXISTS "is_adult" boolean DEFAULT false NOT NULL;
ALTER TABLE "music" ADD COLUMN IF NOT EXISTS "is_safe" boolean DEFAULT true NOT NULL;
ALTER TABLE "music" ADD COLUMN IF NOT EXISTS "popularity" integer;

-- ---------------------------------------------------------------------------
-- Precomputed adult/safe/popularity columns, kept correct by the database.
-- The external scraper writes anime/manga/music and their link tables
-- directly, so every writer is covered by triggers, not by application code.
-- One SQL function per value is shared by the triggers and the backfill.
-- The literals below mirror ADULT_RATINGS / ADULT_GENRES /
-- ADULT_GENRES_WHEN_UNRATED (@anime/constants) and ADULT_MANGA_GENRES
-- (@manga/constants); keep them in sync.
-- ---------------------------------------------------------------------------

-- Values -------------------------------------------------------------------
CREATE FUNCTION anime_adult_value(p_id integer, p_rating text) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(p_rating IN ('Rx - Hentai'), false)
    OR EXISTS (
      SELECT 1 FROM anime_genre ag
      JOIN genre g ON g.mal_id = ag.genre_id
      WHERE ag.anime_id = p_id
        AND (g.name IN ('Hentai')
          OR (p_rating IS NULL AND g.name IN ('Erotica')))
    )
$$;

CREATE FUNCTION manga_adult_value(p_id integer) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM manga_genre mg
    JOIN genre g ON g.mal_id = mg.genre_id
    WHERE mg.manga_id = p_id AND g.name IN ('Hentai', 'Erotica')
  )
$$;

-- A theme is hidden only when every anime it belongs to is adult; a theme
-- linked to no anime stays visible.
CREATE FUNCTION music_safe_value(p_id integer) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT NOT EXISTS (SELECT 1 FROM anime_music WHERE music_id = p_id)
    OR EXISTS (
      SELECT 1 FROM anime_music am
      JOIN anime a ON a.mal_id = am.anime_id
      WHERE am.music_id = p_id AND NOT a.is_adult
    )
$$;

CREATE FUNCTION music_popularity_value(p_id integer) RETURNS integer
LANGUAGE sql STABLE AS $$
  SELECT max(a.members) FROM anime_music am
  JOIN anime a ON a.mal_id = am.anime_id
  WHERE am.music_id = p_id
$$;

-- Refreshers: recompute the affected ids only, write only real changes ------
CREATE FUNCTION anime_refresh_adult(p_ids integer[]) RETURNS void
LANGUAGE sql AS $$
  UPDATE anime a SET is_adult = v.adult
  FROM (
    SELECT x.mal_id, anime_adult_value(x.mal_id, x.rating) AS adult
    FROM anime x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE a.mal_id = v.mal_id AND a.is_adult IS DISTINCT FROM v.adult
$$;

CREATE FUNCTION manga_refresh_adult(p_ids integer[]) RETURNS void
LANGUAGE sql AS $$
  UPDATE manga m SET is_adult = v.adult
  FROM (
    SELECT x.mal_id, manga_adult_value(x.mal_id) AS adult
    FROM manga x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE m.mal_id = v.mal_id AND m.is_adult IS DISTINCT FROM v.adult
$$;

CREATE FUNCTION music_refresh(p_ids integer[]) RETURNS void
LANGUAGE sql AS $$
  UPDATE music m SET is_safe = v.safe, popularity = v.pop
  FROM (
    SELECT x.id, music_safe_value(x.id) AS safe,
      music_popularity_value(x.id) AS pop
    FROM music x WHERE x.id = ANY (p_ids)
  ) v
  WHERE m.id = v.id
    AND (m.is_safe IS DISTINCT FROM v.safe
      OR m.popularity IS DISTINCT FROM v.pop)
$$;

-- anime: own rating -----------------------------------------------------------
CREATE FUNCTION anime_set_adult() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.is_adult := anime_adult_value(NEW.mal_id, NEW.rating);
  RETURN NEW;
END
$$;

CREATE TRIGGER anime_set_adult_insert BEFORE INSERT ON anime
  FOR EACH ROW EXECUTE FUNCTION anime_set_adult();
CREATE TRIGGER anime_set_adult_rating BEFORE UPDATE OF rating ON anime
  FOR EACH ROW EXECUTE FUNCTION anime_set_adult();

-- anime: members / is_adult changed -> linked music -------------------------
CREATE FUNCTION anime_propagate_to_music() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(
    ARRAY(SELECT music_id FROM anime_music WHERE anime_id = NEW.mal_id));
  RETURN NULL;
END
$$;

CREATE TRIGGER anime_propagate_to_music AFTER UPDATE ON anime
  FOR EACH ROW
  WHEN (OLD.members IS DISTINCT FROM NEW.members
    OR OLD.is_adult IS DISTINCT FROM NEW.is_adult)
  EXECUTE FUNCTION anime_propagate_to_music();

-- anime_genre ---------------------------------------------------------------
CREATE FUNCTION anime_genre_ins() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(SELECT anime_id FROM new_rows));
  RETURN NULL;
END
$$;
CREATE FUNCTION anime_genre_del() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(SELECT anime_id FROM old_rows));
  RETURN NULL;
END
$$;
CREATE FUNCTION anime_genre_upd() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(
    SELECT anime_id FROM old_rows UNION SELECT anime_id FROM new_rows));
  RETURN NULL;
END
$$;

CREATE TRIGGER anime_genre_ins AFTER INSERT ON anime_genre
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_ins();
CREATE TRIGGER anime_genre_del AFTER DELETE ON anime_genre
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_del();
CREATE TRIGGER anime_genre_upd AFTER UPDATE ON anime_genre
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_upd();

-- manga_genre ---------------------------------------------------------------
CREATE FUNCTION manga_genre_ins() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(SELECT manga_id FROM new_rows));
  RETURN NULL;
END
$$;
CREATE FUNCTION manga_genre_del() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(SELECT manga_id FROM old_rows));
  RETURN NULL;
END
$$;
CREATE FUNCTION manga_genre_upd() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(
    SELECT manga_id FROM old_rows UNION SELECT manga_id FROM new_rows));
  RETURN NULL;
END
$$;

CREATE TRIGGER manga_genre_ins AFTER INSERT ON manga_genre
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_ins();
CREATE TRIGGER manga_genre_del AFTER DELETE ON manga_genre
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_del();
CREATE TRIGGER manga_genre_upd AFTER UPDATE ON manga_genre
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_upd();

-- anime_music (a link added, removed or repointed) --------------------------
CREATE FUNCTION anime_music_ins() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(SELECT music_id FROM new_rows));
  RETURN NULL;
END
$$;
CREATE FUNCTION anime_music_del() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(SELECT music_id FROM old_rows));
  RETURN NULL;
END
$$;
CREATE FUNCTION anime_music_upd() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(
    SELECT music_id FROM old_rows UNION SELECT music_id FROM new_rows));
  RETURN NULL;
END
$$;

CREATE TRIGGER anime_music_ins AFTER INSERT ON anime_music
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_ins();
CREATE TRIGGER anime_music_del AFTER DELETE ON anime_music
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_del();
CREATE TRIGGER anime_music_upd AFTER UPDATE ON anime_music
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_upd();

-- Step A, part 2: concurrency + TRUNCATE hardening (drizzle/0034_adult_flag_concurrency.sql)
-- Concurrency and TRUNCATE hardening of the derived adult/safe/popularity
-- columns (follow-up of 0033). Parent rows are locked in id order before a
-- recompute, so a concurrent writer waits and then recomputes from committed
-- data instead of overwriting with a stale value.

-- Refreshers lock the rows they are about to rewrite (ordered: no deadlocks
-- between statements touching the same ids) -----------------------------------
CREATE OR REPLACE FUNCTION anime_refresh_adult(p_ids integer[]) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM anime WHERE mal_id = ANY (p_ids) ORDER BY mal_id FOR UPDATE;
  UPDATE anime a SET is_adult = v.adult
  FROM (
    SELECT x.mal_id, anime_adult_value(x.mal_id, x.rating) AS adult
    FROM anime x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE a.mal_id = v.mal_id AND a.is_adult IS DISTINCT FROM v.adult;
END
$$;

CREATE OR REPLACE FUNCTION manga_refresh_adult(p_ids integer[]) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM manga WHERE mal_id = ANY (p_ids) ORDER BY mal_id FOR UPDATE;
  UPDATE manga m SET is_adult = v.adult
  FROM (
    SELECT x.mal_id, manga_adult_value(x.mal_id) AS adult
    FROM manga x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE m.mal_id = v.mal_id AND m.is_adult IS DISTINCT FROM v.adult;
END
$$;

CREATE OR REPLACE FUNCTION music_refresh(p_ids integer[]) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM music WHERE id = ANY (p_ids) ORDER BY id FOR UPDATE;
  UPDATE music m SET is_safe = v.safe, popularity = v.pop
  FROM (
    SELECT x.id, music_safe_value(x.id) AS safe,
      music_popularity_value(x.id) AS pop
    FROM music x WHERE x.id = ANY (p_ids)
  ) v
  WHERE m.id = v.id
    AND (m.is_safe IS DISTINCT FROM v.safe
      OR m.popularity IS DISTINCT FROM v.pop);
END
$$;

-- A new/repointed link share-locks its anime first: a concurrent genre or
-- rating change of that anime waits for this transaction, then propagates to
-- the (now committed) link instead of racing past it -------------------------
CREATE OR REPLACE FUNCTION anime_music_ins() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM anime
    WHERE mal_id IN (SELECT anime_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM music_refresh(ARRAY(SELECT music_id FROM new_rows));
  RETURN NULL;
END
$$;

CREATE OR REPLACE FUNCTION anime_music_upd() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM anime
    WHERE mal_id IN (SELECT anime_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM music_refresh(ARRAY(
    SELECT music_id FROM old_rows UNION SELECT music_id FROM new_rows));
  RETURN NULL;
END
$$;

-- TRUNCATE fires no row or transition-table trigger: refresh everything ------
CREATE FUNCTION anime_genre_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(SELECT mal_id FROM anime));
  RETURN NULL;
END
$$;

CREATE FUNCTION manga_genre_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(SELECT mal_id FROM manga));
  RETURN NULL;
END
$$;

CREATE FUNCTION anime_music_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(SELECT id FROM music));
  RETURN NULL;
END
$$;

CREATE TRIGGER anime_genre_truncate AFTER TRUNCATE ON anime_genre
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_truncate();
CREATE TRIGGER manga_genre_truncate AFTER TRUNCATE ON manga_genre
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_truncate();
CREATE TRIGGER anime_music_truncate AFTER TRUNCATE ON anime_music
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_truncate();

-- === Step B: backfill (run after step A) =======================================
UPDATE anime SET is_adult = true WHERE NOT is_adult AND anime_adult_value(mal_id, rating);
UPDATE manga SET is_adult = true WHERE NOT is_adult AND manga_adult_value(mal_id);
SELECT music_refresh(ARRAY(SELECT id FROM music));

-- === Step C: indexes (outside a transaction: CONCURRENTLY) =====================
VACUUM (ANALYZE) anime, manga, music;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "anime_safe_mal_id_idx" ON "anime" USING btree ("mal_id") WHERE NOT "anime"."is_adult";
CREATE INDEX CONCURRENTLY IF NOT EXISTS "manga_safe_mal_id_idx" ON "manga" USING btree ("mal_id") WHERE NOT "manga"."is_adult";
CREATE INDEX CONCURRENTLY IF NOT EXISTS "music_safe_popularity_idx" ON "music" USING btree ("popularity" DESC NULLS LAST,"id") WHERE "music"."is_safe";

-- === Rollback ==================================================================
-- DROP INDEX CONCURRENTLY IF EXISTS anime_safe_mal_id_idx;
-- DROP INDEX CONCURRENTLY IF EXISTS manga_safe_mal_id_idx;
-- DROP INDEX CONCURRENTLY IF EXISTS music_safe_popularity_idx;
-- DROP TRIGGER anime_set_adult_insert ON anime; DROP TRIGGER anime_set_adult_rating ON anime;
-- DROP TRIGGER anime_propagate_to_music ON anime;
-- DROP TRIGGER anime_genre_ins ON anime_genre; DROP TRIGGER anime_genre_del ON anime_genre; DROP TRIGGER anime_genre_upd ON anime_genre;
-- DROP TRIGGER manga_genre_ins ON manga_genre; DROP TRIGGER manga_genre_del ON manga_genre; DROP TRIGGER manga_genre_upd ON manga_genre;
-- DROP TRIGGER anime_genre_truncate ON anime_genre; DROP TRIGGER manga_genre_truncate ON manga_genre; DROP TRIGGER anime_music_truncate ON anime_music;
-- DROP TRIGGER anime_music_ins ON anime_music; DROP TRIGGER anime_music_del ON anime_music; DROP TRIGGER anime_music_upd ON anime_music;
-- DROP FUNCTION anime_adult_value, manga_adult_value, music_safe_value, music_popularity_value,
--   anime_refresh_adult, manga_refresh_adult, music_refresh, anime_set_adult, anime_propagate_to_music,
--   anime_genre_ins, anime_genre_del, anime_genre_upd, manga_genre_ins, manga_genre_del, manga_genre_upd,
--   anime_music_ins, anime_music_del, anime_music_upd,
--   anime_genre_truncate, manga_genre_truncate, anime_music_truncate;
-- ALTER TABLE anime DROP COLUMN is_adult; ALTER TABLE manga DROP COLUMN is_adult;
-- ALTER TABLE music DROP COLUMN is_safe, DROP COLUMN popularity;
