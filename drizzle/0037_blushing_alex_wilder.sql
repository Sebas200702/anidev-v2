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
ALTER TABLE "character" ADD COLUMN IF NOT EXISTS "is_safe" boolean DEFAULT true NOT NULL;--> statement-breakpoint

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
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION anime_character_del() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM old_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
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
$$;--> statement-breakpoint

CREATE OR REPLACE FUNCTION manga_character_ins() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM manga
    WHERE mal_id IN (SELECT manga_id FROM new_rows)
    ORDER BY mal_id FOR SHARE;
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION manga_character_del() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(ARRAY(SELECT character_id FROM old_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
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
$$;--> statement-breakpoint

DROP TRIGGER IF EXISTS anime_character_ins ON anime_character;--> statement-breakpoint
DROP TRIGGER IF EXISTS anime_character_del ON anime_character;--> statement-breakpoint
DROP TRIGGER IF EXISTS anime_character_upd ON anime_character;--> statement-breakpoint
DROP TRIGGER IF EXISTS manga_character_ins ON manga_character;--> statement-breakpoint
DROP TRIGGER IF EXISTS manga_character_del ON manga_character;--> statement-breakpoint
DROP TRIGGER IF EXISTS manga_character_upd ON manga_character;--> statement-breakpoint
CREATE TRIGGER anime_character_ins AFTER INSERT ON anime_character
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_character_ins();--> statement-breakpoint
CREATE TRIGGER anime_character_del AFTER DELETE ON anime_character
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_character_del();--> statement-breakpoint
CREATE TRIGGER anime_character_upd AFTER UPDATE ON anime_character
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_character_upd();--> statement-breakpoint
CREATE TRIGGER manga_character_ins AFTER INSERT ON manga_character
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_character_ins();--> statement-breakpoint
CREATE TRIGGER manga_character_del AFTER DELETE ON manga_character
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_character_del();--> statement-breakpoint
CREATE TRIGGER manga_character_upd AFTER UPDATE ON manga_character
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_character_upd();--> statement-breakpoint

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
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION manga_propagate_to_character() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(
    ARRAY(SELECT character_id FROM manga_character WHERE manga_id = NEW.mal_id));
  RETURN NULL;
END
$$;--> statement-breakpoint
DROP TRIGGER IF EXISTS anime_propagate_to_character ON anime;--> statement-breakpoint
DROP TRIGGER IF EXISTS manga_propagate_to_character ON manga;--> statement-breakpoint
CREATE TRIGGER anime_propagate_to_character AFTER UPDATE ON anime
  FOR EACH ROW WHEN (OLD.is_adult IS DISTINCT FROM NEW.is_adult)
  EXECUTE FUNCTION anime_propagate_to_character();--> statement-breakpoint
CREATE TRIGGER manga_propagate_to_character AFTER UPDATE ON manga
  FOR EACH ROW WHEN (OLD.is_adult IS DISTINCT FROM NEW.is_adult)
  EXECUTE FUNCTION manga_propagate_to_character();--> statement-breakpoint

-- TRUNCATE fires no transition-table trigger: refresh everything --------------
CREATE OR REPLACE FUNCTION character_link_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM character_refresh_safe(ARRAY(SELECT mal_id FROM "character"));
  RETURN NULL;
END
$$;--> statement-breakpoint
DROP TRIGGER IF EXISTS anime_character_truncate ON anime_character;--> statement-breakpoint
DROP TRIGGER IF EXISTS manga_character_truncate ON manga_character;--> statement-breakpoint
CREATE TRIGGER anime_character_truncate AFTER TRUNCATE ON anime_character
  FOR EACH STATEMENT EXECUTE FUNCTION character_link_truncate();--> statement-breakpoint
CREATE TRIGGER manga_character_truncate AFTER TRUNCATE ON manga_character
  FOR EACH STATEMENT EXECUTE FUNCTION character_link_truncate();--> statement-breakpoint

-- Backfill (triggers already exist, so concurrent writers are not missed) -----
UPDATE "character" SET is_safe = false
WHERE is_safe AND NOT character_safe_value(mal_id);--> statement-breakpoint

-- Partial index for the sitemap shape (built after the backfill) -------------
CREATE INDEX IF NOT EXISTS "character_safe_mal_id_idx" ON "character" USING btree ("mal_id") WHERE "character"."is_safe" AND "character"."name" NOT LIKE 'Personaje %';
