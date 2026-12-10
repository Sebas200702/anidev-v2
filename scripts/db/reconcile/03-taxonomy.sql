-- 03-taxonomy.sql — split themes/demographics out of `genre` (spec S7).
--   * genre rows whose lower(trim(name)) is a theme/demographic name: their
--     anime_genre/manga_genre links become *_theme / *_demographic links
--     (matched by NAME, never by id), then the genre rows are removed.
--   * Boys Love / Girls Love stay genres (real MAL genres, used by search).
--   * non-genre junk ("Eligible Titles for You Should Read This") is removed.
--   * remaining genre rows that share a name are merged into the lowest id.
-- One transaction, idempotent, per-step counts as NOTICEs. Fixture rows
-- (genres 990001 / 999000011, anime/manga ids 999000000..999999999) are never
-- touched (S9). Run with ON_ERROR_STOP and capture stderr (NOTICEs).
--
-- ANIME-ONLY ID CORRECTION: in `anime_genre` the ids 41/42 hold different
-- data than their names say (genre 42 "Josei" = exactly the Seinen titles,
-- 1217/1217 also in anime_demographic 42 Seinen; genre 41 "Seinen" = Suspense
-- titles, e.g. Death Note / Steins;Gate, and no anime is linked to 45
-- Suspense). manga_genre is right (41 Seinen, 42 Josei). Moving anime by name
-- would tag 1217 Seinen anime as Josei, so for anime 42 -> demographic 42
-- (Seinen) and 41 -> genre 45 (Suspense). Guarded: only when the evidence
-- above still holds.
\set ON_ERROR_STOP on
BEGIN;

-- Genres that must stay genres even though `demographic` has a same-name row.
CREATE TEMP TABLE _keep (name text PRIMARY KEY) ON COMMIT DROP;
INSERT INTO _keep VALUES ('girls love'), ('boys love');

-- Misplaced genre -> target, by name. kind: theme | demographic | genre.
CREATE TEMP TABLE _amap (genre_id int PRIMARY KEY, kind text, target_id int)
  ON COMMIT DROP;
INSERT INTO _amap
SELECT g.mal_id, x.kind, x.target_id
FROM genre g
JOIN LATERAL (
  SELECT 'theme' AS kind, min(t.mal_id) AS target_id FROM theme t
   WHERE lower(trim(t.name)) = lower(trim(g.name))
  UNION ALL
  SELECT 'demographic', min(d.mal_id) FROM demographic d
   WHERE lower(trim(d.name)) = lower(trim(g.name))
) x ON x.target_id IS NOT NULL
WHERE g.mal_id NOT IN (990001, 999000011)
  AND lower(trim(g.name)) NOT IN (SELECT name FROM _keep)
ON CONFLICT DO NOTHING;
CREATE TEMP TABLE _mmap AS SELECT * FROM _amap;
ALTER TABLE _mmap ADD PRIMARY KEY (genre_id);

DO $$
DECLARE n bigint;
BEGIN
  -- Anime-only id corrections (see header).
  IF EXISTS (SELECT 1 FROM genre WHERE mal_id = 42 AND lower(name) = 'josei')
     AND EXISTS (SELECT 1 FROM demographic WHERE mal_id = 42
                 AND lower(name) = 'seinen')
     AND NOT EXISTS (
       SELECT 1 FROM anime_genre ag WHERE ag.genre_id = 42
         AND ag.anime_id NOT BETWEEN 999000000 AND 999999999
         AND NOT EXISTS (SELECT 1 FROM anime_demographic d
                         WHERE d.anime_id = ag.anime_id
                           AND d.demographic_id = 42)) THEN
    UPDATE _amap SET kind = 'demographic', target_id = 42 WHERE genre_id = 42;
    RAISE NOTICE 'anime id correction: genre 42 (Josei) -> demographic 42 (Seinen)';
  ELSE
    RAISE NOTICE 'anime id correction 42: skipped (evidence no longer holds)';
  END IF;
  IF EXISTS (SELECT 1 FROM genre WHERE mal_id = 41 AND lower(name) = 'seinen')
     AND EXISTS (SELECT 1 FROM genre WHERE mal_id = 45
                 AND lower(name) = 'suspense')
     AND NOT EXISTS (SELECT 1 FROM anime_genre WHERE genre_id = 45) THEN
    INSERT INTO _amap VALUES (41, 'genre', 45)
      ON CONFLICT (genre_id) DO UPDATE SET kind = 'genre', target_id = 45;
    RAISE NOTICE 'anime id correction: genre 41 (Seinen) -> genre 45 (Suspense)';
  ELSE
    RAISE NOTICE 'anime id correction 41: skipped (evidence no longer holds)';
  END IF;

  -- ------------------------------------------------------------- anime
  INSERT INTO anime_theme (anime_id, theme_id)
  SELECT ag.anime_id, m.target_id FROM anime_genre ag
  JOIN _amap m ON m.genre_id = ag.genre_id AND m.kind = 'theme'
  WHERE ag.anime_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_theme: links inserted = %', n;

  INSERT INTO anime_demographic (anime_id, demographic_id)
  SELECT ag.anime_id, m.target_id FROM anime_genre ag
  JOIN _amap m ON m.genre_id = ag.genre_id AND m.kind = 'demographic'
  WHERE ag.anime_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_demographic: links inserted = %', n;

  INSERT INTO anime_genre (anime_id, genre_id)
  SELECT ag.anime_id, m.target_id FROM anime_genre ag
  JOIN _amap m ON m.genre_id = ag.genre_id AND m.kind = 'genre'
  WHERE ag.anime_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_genre: corrected links inserted = %', n;

  DELETE FROM anime_genre ag USING _amap m
  WHERE m.genre_id = ag.genre_id
    AND ag.anime_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_genre: misplaced links deleted = %', n;

  -- ------------------------------------------------------------- manga
  INSERT INTO manga_theme (manga_id, theme_id)
  SELECT mg.manga_id, m.target_id FROM manga_genre mg
  JOIN _mmap m ON m.genre_id = mg.genre_id AND m.kind = 'theme'
  WHERE mg.manga_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_theme: links inserted = %', n;

  INSERT INTO manga_demographic (manga_id, demographic_id)
  SELECT mg.manga_id, m.target_id FROM manga_genre mg
  JOIN _mmap m ON m.genre_id = mg.genre_id AND m.kind = 'demographic'
  WHERE mg.manga_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_demographic: links inserted = %', n;

  DELETE FROM manga_genre mg USING _mmap m
  WHERE m.genre_id = mg.genre_id
    AND mg.manga_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_genre: misplaced links deleted = %', n;

  -- Genre rows: only when nothing (e.g. a fixture link) still points at them.
  DELETE FROM genre g USING _amap m
  WHERE m.genre_id = g.mal_id
    AND NOT EXISTS (SELECT 1 FROM anime_genre WHERE genre_id = g.mal_id)
    AND NOT EXISTS (SELECT 1 FROM manga_genre WHERE genre_id = g.mal_id);
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'genre: misplaced rows deleted = %', n;

  -- ------------------------------------------------------------- junk
  DELETE FROM anime_genre ag USING genre g
  WHERE g.mal_id = ag.genre_id AND g.name ILIKE 'Eligible Titles%'
    AND g.mal_id NOT IN (990001, 999000011);
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_genre: junk links deleted = %', n;
  DELETE FROM manga_genre mg USING genre g
  WHERE g.mal_id = mg.genre_id AND g.name ILIKE 'Eligible Titles%'
    AND g.mal_id NOT IN (990001, 999000011);
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_genre: junk links deleted = %', n;
  DELETE FROM genre WHERE name ILIKE 'Eligible Titles%'
    AND mal_id NOT IN (990001, 999000011);
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'genre: junk rows deleted = %', n;

  -- ------------------------------------------------- remaining name dupes
  -- Merge into the lowest mal_id (Josei 42/43 is already handled above).
  CREATE TEMP TABLE _gdupe ON COMMIT DROP AS
  SELECT g.mal_id AS dup_id,
         min(g.mal_id) OVER (PARTITION BY lower(trim(g.name))) AS keep_id
  FROM genre g WHERE g.mal_id NOT IN (990001, 999000011);
  DELETE FROM _gdupe WHERE dup_id = keep_id;

  INSERT INTO anime_genre (anime_id, genre_id)
  SELECT ag.anime_id, d.keep_id FROM anime_genre ag
  JOIN _gdupe d ON d.dup_id = ag.genre_id
  WHERE ag.anime_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  INSERT INTO manga_genre (manga_id, genre_id)
  SELECT mg.manga_id, d.keep_id FROM manga_genre mg
  JOIN _gdupe d ON d.dup_id = mg.genre_id
  WHERE mg.manga_id NOT BETWEEN 999000000 AND 999999999
  ON CONFLICT DO NOTHING;
  DELETE FROM genre g USING _gdupe d
  WHERE g.mal_id = d.dup_id
    AND NOT EXISTS (SELECT 1 FROM anime_genre WHERE genre_id = g.mal_id
      AND anime_id BETWEEN 999000000 AND 999999999)
    AND NOT EXISTS (SELECT 1 FROM manga_genre WHERE genre_id = g.mal_id
      AND manga_id BETWEEN 999000000 AND 999999999);
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'genre: duplicate-name rows merged = %', n;
END $$;

COMMIT;
