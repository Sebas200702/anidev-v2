ALTER TABLE "anime" ADD COLUMN "is_adult" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "manga" ADD COLUMN "is_adult" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "music" ADD COLUMN "is_safe" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "music" ADD COLUMN "popularity" integer;--> statement-breakpoint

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
$$;--> statement-breakpoint

CREATE FUNCTION manga_adult_value(p_id integer) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM manga_genre mg
    JOIN genre g ON g.mal_id = mg.genre_id
    WHERE mg.manga_id = p_id AND g.name IN ('Hentai', 'Erotica')
  )
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

CREATE FUNCTION music_popularity_value(p_id integer) RETURNS integer
LANGUAGE sql STABLE AS $$
  SELECT max(a.members) FROM anime_music am
  JOIN anime a ON a.mal_id = am.anime_id
  WHERE am.music_id = p_id
$$;--> statement-breakpoint

-- Refreshers: recompute the affected ids only, write only real changes ------
CREATE FUNCTION anime_refresh_adult(p_ids integer[]) RETURNS void
LANGUAGE sql AS $$
  UPDATE anime a SET is_adult = v.adult
  FROM (
    SELECT x.mal_id, anime_adult_value(x.mal_id, x.rating) AS adult
    FROM anime x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE a.mal_id = v.mal_id AND a.is_adult IS DISTINCT FROM v.adult
$$;--> statement-breakpoint

CREATE FUNCTION manga_refresh_adult(p_ids integer[]) RETURNS void
LANGUAGE sql AS $$
  UPDATE manga m SET is_adult = v.adult
  FROM (
    SELECT x.mal_id, manga_adult_value(x.mal_id) AS adult
    FROM manga x WHERE x.mal_id = ANY (p_ids)
  ) v
  WHERE m.mal_id = v.mal_id AND m.is_adult IS DISTINCT FROM v.adult
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

-- anime: own rating -----------------------------------------------------------
CREATE FUNCTION anime_set_adult() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.is_adult := anime_adult_value(NEW.mal_id, NEW.rating);
  RETURN NEW;
END
$$;--> statement-breakpoint

CREATE TRIGGER anime_set_adult_insert BEFORE INSERT ON anime
  FOR EACH ROW EXECUTE FUNCTION anime_set_adult();--> statement-breakpoint
CREATE TRIGGER anime_set_adult_rating BEFORE UPDATE OF rating ON anime
  FOR EACH ROW EXECUTE FUNCTION anime_set_adult();--> statement-breakpoint

-- anime: members / is_adult changed -> linked music -------------------------
CREATE FUNCTION anime_propagate_to_music() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(
    ARRAY(SELECT music_id FROM anime_music WHERE anime_id = NEW.mal_id));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE TRIGGER anime_propagate_to_music AFTER UPDATE ON anime
  FOR EACH ROW
  WHEN (OLD.members IS DISTINCT FROM NEW.members
    OR OLD.is_adult IS DISTINCT FROM NEW.is_adult)
  EXECUTE FUNCTION anime_propagate_to_music();--> statement-breakpoint

-- anime_genre ---------------------------------------------------------------
CREATE FUNCTION anime_genre_ins() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(SELECT anime_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE FUNCTION anime_genre_del() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(SELECT anime_id FROM old_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE FUNCTION anime_genre_upd() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(
    SELECT anime_id FROM old_rows UNION SELECT anime_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE TRIGGER anime_genre_ins AFTER INSERT ON anime_genre
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_ins();--> statement-breakpoint
CREATE TRIGGER anime_genre_del AFTER DELETE ON anime_genre
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_del();--> statement-breakpoint
CREATE TRIGGER anime_genre_upd AFTER UPDATE ON anime_genre
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_upd();--> statement-breakpoint

-- manga_genre ---------------------------------------------------------------
CREATE FUNCTION manga_genre_ins() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(SELECT manga_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE FUNCTION manga_genre_del() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(SELECT manga_id FROM old_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE FUNCTION manga_genre_upd() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(
    SELECT manga_id FROM old_rows UNION SELECT manga_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE TRIGGER manga_genre_ins AFTER INSERT ON manga_genre
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_ins();--> statement-breakpoint
CREATE TRIGGER manga_genre_del AFTER DELETE ON manga_genre
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_del();--> statement-breakpoint
CREATE TRIGGER manga_genre_upd AFTER UPDATE ON manga_genre
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_upd();--> statement-breakpoint

-- anime_music (a link added, removed or repointed) --------------------------
CREATE FUNCTION anime_music_ins() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(SELECT music_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE FUNCTION anime_music_del() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(SELECT music_id FROM old_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE FUNCTION anime_music_upd() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(
    SELECT music_id FROM old_rows UNION SELECT music_id FROM new_rows));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE TRIGGER anime_music_ins AFTER INSERT ON anime_music
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_ins();--> statement-breakpoint
CREATE TRIGGER anime_music_del AFTER DELETE ON anime_music
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_del();--> statement-breakpoint
CREATE TRIGGER anime_music_upd AFTER UPDATE ON anime_music
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_upd();--> statement-breakpoint

-- Backfill (triggers already exist, so concurrent writers are not missed) ---
UPDATE anime SET is_adult = true WHERE NOT is_adult AND anime_adult_value(mal_id, rating);--> statement-breakpoint
UPDATE manga SET is_adult = true WHERE NOT is_adult AND manga_adult_value(mal_id);--> statement-breakpoint
SELECT music_refresh(ARRAY(SELECT id FROM music));--> statement-breakpoint

-- Partial indexes (built after the backfill) ----------------------------------
CREATE INDEX "anime_safe_mal_id_idx" ON "anime" USING btree ("mal_id") WHERE NOT "anime"."is_adult";--> statement-breakpoint
CREATE INDEX "manga_safe_mal_id_idx" ON "manga" USING btree ("mal_id") WHERE NOT "manga"."is_adult";--> statement-breakpoint
CREATE INDEX "music_safe_popularity_idx" ON "music" USING btree ("popularity" DESC NULLS LAST,"id") WHERE "music"."is_safe";
