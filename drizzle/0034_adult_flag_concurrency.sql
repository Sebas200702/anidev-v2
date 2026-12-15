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
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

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
$$;--> statement-breakpoint

-- TRUNCATE fires no row or transition-table trigger: refresh everything ------
CREATE FUNCTION anime_genre_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM anime_refresh_adult(ARRAY(SELECT mal_id FROM anime));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE FUNCTION manga_genre_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM manga_refresh_adult(ARRAY(SELECT mal_id FROM manga));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE FUNCTION anime_music_truncate() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM music_refresh(ARRAY(SELECT id FROM music));
  RETURN NULL;
END
$$;--> statement-breakpoint

CREATE TRIGGER anime_genre_truncate AFTER TRUNCATE ON anime_genre
  FOR EACH STATEMENT EXECUTE FUNCTION anime_genre_truncate();--> statement-breakpoint
CREATE TRIGGER manga_genre_truncate AFTER TRUNCATE ON manga_genre
  FOR EACH STATEMENT EXECUTE FUNCTION manga_genre_truncate();--> statement-breakpoint
CREATE TRIGGER anime_music_truncate AFTER TRUNCATE ON anime_music
  FOR EACH STATEMENT EXECUTE FUNCTION anime_music_truncate();
