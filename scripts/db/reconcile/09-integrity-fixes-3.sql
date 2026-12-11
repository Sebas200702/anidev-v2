-- 09-integrity-fixes-3.sql — deterministic integrity fixes, third pass (spec
-- S12, odd/tasks/kitsu-mapping-repair.md).
--   (a) numbered generic episode titles (Special N, Chapter N, Part N,
--       Volume N, quoted "Episode N", pinyin ordinals "Di Yi Ji") -> the
--       scraper's placeholder shape 'Episode ' || lpad(number, 2, '0').
--   (b) single-episode anime (anime.episodes = 1, or exactly one episode row)
--       whose ONLY episode row holds a placeholder or 'Complete Movie' ->
--       the episode title becomes the anime title.
--   (c) episode titles copied across unrelated anime (>= 3 identical real
--       titles at the same number, no anime_relation either way): the later
--       aired_from side is reset to the placeholder, unless that side has a
--       completed malEpisodeTitles task (then the other side is reset); both
--       completed, or an undated/equal pair -> report only.
--   (d) MAL characters sharing an anilist_id (other than 36309): the row whose
--       mal_id equals it keeps it, the other rows' anilist_id -> NULL. Groups
--       without exactly one such row, or where character_external contradicts,
--       are reported. Real/real characters are never merged.
--   (e) synthetic songs (id >= 1e9) whose normalised title equals exactly one
--       real song of the same anime and type merge into it (merge block of
--       04/05/08).
--   (f) finished anime whose aired_to equals aired_from or falls on day 1 of
--       a month while dated episodes run past it by > 31 days -> aired_to =
--       latest episode date.
-- One transaction, idempotent (a second run changes 0 rows), per-step counts
-- as NOTICEs. Fixture rows (ids 999000000..999999999) are never touched.
-- Run after 01..08 (08 first: its (d) removes wrong episode dates that would
-- otherwise inflate (f)). Run with ON_ERROR_STOP, capture stderr.
\set ON_ERROR_STOP on
BEGIN;

-- ================================ (a) numbered generic episode titles
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM episode e
  WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999
    AND (lower(trim(e.title)) ~ '^(special|chapter|part|volume)\s*\d+$'
      OR trim(e.title) ~ '^"\s*episode\s*\d+\s*"$'
      OR lower(trim(e.title)) ~ '^di [a-z]+ ji$');
  RAISE NOTICE '(a) numbered generic episode titles (-> Episode NN) = %', n;
  SELECT count(DISTINCT e.anime_id) INTO n FROM episode e
  WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999
    AND (lower(trim(e.title)) ~ '^(special|chapter|part|volume)\s*\d+$'
      OR trim(e.title) ~ '^"\s*episode\s*\d+\s*"$'
      OR lower(trim(e.title)) ~ '^di [a-z]+ ji$');
  RAISE NOTICE '(a) ... anime affected = %', n;
END $$;

UPDATE episode e
SET title = 'Episode ' || lpad(e.number::text, 2, '0')
WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999
  AND (lower(trim(e.title)) ~ '^(special|chapter|part|volume)\s*\d+$'
    OR trim(e.title) ~ '^"\s*episode\s*\d+\s*"$'
    OR lower(trim(e.title)) ~ '^di [a-z]+ ji$');

-- ============================== (b) single-episode anime -> anime title
-- "Only episode": the anime has exactly one episode row (episodes = 1 or the
-- single row alone is the whole list). Its title must be a placeholder.
CREATE TEMP TABLE _single ON COMMIT DROP AS
SELECT e.id, a.mal_id AS anime_id, a.title
FROM anime a
JOIN (SELECT anime_id, count(*) AS n FROM episode GROUP BY anime_id) c
  ON c.anime_id = a.mal_id AND c.n = 1
JOIN episode e ON e.anime_id = a.mal_id
WHERE a.mal_id NOT BETWEEN 999000000 AND 999999999
  AND (a.episodes = 1 OR c.n = 1)
  AND nullif(trim(a.title), '') IS NOT NULL
  -- a generic anime title (e.g. "#1") would be re-normalised by 08 (a): skip.
  AND NOT (lower(btrim(a.title)) ~ '^(complete movie|untitled|tba|ova|oad)$'
    OR btrim(a.title) ~ '^#\s*\d+$'
    OR lower(btrim(a.title)) ~ '^act\s*\d+$'
    OR lower(btrim(a.title)) ~ '^(special|chapter|part|volume)\s*\d+$'
    OR btrim(a.title) ~* '^"\s*episode\s*\d+\s*"$'
    OR lower(btrim(a.title)) ~ '^di [a-z]+ ji$')
  AND (lower(trim(e.title)) ~ '^episode\s*#?\d+$'
    OR lower(trim(e.title)) = 'complete movie')
  AND e.title IS DISTINCT FROM a.title;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _single;
  RAISE NOTICE '(b) single-episode anime, placeholder title -> anime title = %', n;
END $$;

UPDATE episode e SET title = s.title FROM _single s WHERE e.id = s.id;

-- ========================== (c) titles copied across unrelated anime
-- Identical, real (non-generic, > 8 chars) titles at the same episode number.
CREATE TEMP TABLE _shared ON COMMIT DROP AS
SELECT e1.id AS ida, e2.id AS idb, e1.anime_id AS a, e2.anime_id AS b
FROM episode e1
JOIN episode e2 ON e2.title = e1.title AND e2.number = e1.number
  AND e1.anime_id < e2.anime_id
WHERE e1.anime_id NOT BETWEEN 999000000 AND 999999999
  AND e2.anime_id NOT BETWEEN 999000000 AND 999999999
  AND length(btrim(e1.title)) > 8
  AND btrim(e1.title) !~* '^("?episode\s*#?\d+"?|complete movie|untitled|tba|ova|oad|#\s*\d+|act\s*\d+|(special|chapter|part|volume|vol\.?|story|scene)\W*\d+|di [a-z]+ ji)$';
CREATE INDEX ON _shared (a, b);

CREATE TEMP TABLE _cpair ON COMMIT DROP AS
SELECT s.a, s.b, count(*) AS n
FROM _shared s
GROUP BY s.a, s.b
HAVING count(*) >= 3
  AND NOT EXISTS (SELECT 1 FROM anime_relation r
    WHERE (r.anime_id = s.a AND r.related_anime_id = s.b)
       OR (r.anime_id = s.b AND r.related_anime_id = s.a));

-- victim: the later aired_from side; the other one when that side has
-- completed MAL episode titles. NULL = report only.
CREATE TEMP TABLE _cdec ON COMMIT DROP AS
SELECT p.a, p.b,
  CASE
    WHEN fa.aired_from IS NULL OR fb.aired_from IS NULL
      OR fa.aired_from = fb.aired_from THEN NULL
    WHEN ca AND cb THEN NULL
    WHEN fb.aired_from > fa.aired_from THEN CASE WHEN cb THEN p.a ELSE p.b END
    ELSE CASE WHEN ca THEN p.b ELSE p.a END
  END AS victim,
  (fa.aired_from IS NULL OR fb.aired_from IS NULL
    OR fa.aired_from = fb.aired_from) AS undated,
  (ca AND cb) AS both_done,
  (CASE WHEN fb.aired_from > fa.aired_from THEN cb ELSE ca END) AS swapped
FROM _cpair p
JOIN anime fa ON fa.mal_id = p.a
JOIN anime fb ON fb.mal_id = p.b
CROSS JOIN LATERAL (SELECT EXISTS (SELECT 1 FROM ingest.task t
    WHERE t.source = 'malEpisodeTitles' AND t.status = 'completed'
      AND t.entity_id = 'episode_titles_' || p.a) AS ca,
  EXISTS (SELECT 1 FROM ingest.task t
    WHERE t.source = 'malEpisodeTitles' AND t.status = 'completed'
      AND t.entity_id = 'episode_titles_' || p.b) AS cb) d;

CREATE TEMP TABLE _creset ON COMMIT DROP AS
SELECT DISTINCT CASE WHEN d.victim = s.a THEN s.ida ELSE s.idb END AS id,
  d.victim AS anime_id
FROM _shared s
JOIN _cdec d ON d.a = s.a AND d.b = s.b AND d.victim IS NOT NULL;
CREATE INDEX ON _creset (id);

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _cpair;
  RAISE NOTICE '(c) unrelated pairs sharing >= 3 real titles = %', n;
  SELECT count(*) INTO n FROM _cdec WHERE victim IS NOT NULL;
  RAISE NOTICE '(c) ... pairs decided (one side reset) = %', n;
  SELECT count(*) INTO n FROM _cdec WHERE victim IS NOT NULL AND swapped;
  RAISE NOTICE '(c) ... of which the later side held completed MAL titles (other side reset) = %', n;
  SELECT count(*) INTO n FROM _cdec WHERE victim IS NULL AND both_done;
  RAISE NOTICE '(c) REPORT pairs with completed MAL titles on both sides (not touched) = %', n;
  SELECT count(*) INTO n FROM _cdec WHERE victim IS NULL AND undated
    AND NOT both_done;
  RAISE NOTICE '(c) REPORT pairs with a NULL/equal aired_from (not touched) = %', n;
  SELECT count(*) INTO n FROM _creset;
  RAISE NOTICE '(c) episode titles reset to Episode NN = %', n;
  SELECT count(DISTINCT anime_id) INTO n FROM _creset;
  RAISE NOTICE '(c) ... anime affected = %', n;
END $$;

UPDATE episode e
SET title = 'Episode ' || lpad(e.number::text, 2, '0')
FROM _creset r WHERE e.id = r.id;

-- ================================= (d) shared AniList id on MAL characters
CREATE TEMP TABLE _cgrp ON COMMIT DROP AS
SELECT c.mal_id, c.anilist_id, (c.mal_id = c.anilist_id) AS is_owner,
  EXISTS (SELECT 1 FROM character_external x
    WHERE x.character_id = c.mal_id AND x.anilist_id = c.anilist_id)
    AS ext_confirms
FROM character c
WHERE c.anilist_id IS NOT NULL AND c.anilist_id <> 36309
  AND c.mal_id < 1000000000
  AND c.mal_id NOT BETWEEN 999000000 AND 999999999
  AND c.anilist_id IN (SELECT c2.anilist_id FROM character c2
    WHERE c2.anilist_id IS NOT NULL AND c2.anilist_id <> 36309
      AND c2.mal_id < 1000000000
      AND c2.mal_id NOT BETWEEN 999000000 AND 999999999
    GROUP BY c2.anilist_id HAVING count(*) > 1);

-- Decided: exactly one owner row and no non-owner row confirmed by
-- character_external. The non-owner rows lose the id.
CREATE TEMP TABLE _cfix ON COMMIT DROP AS
SELECT g.mal_id, g.anilist_id
FROM _cgrp g
WHERE NOT g.is_owner
  AND g.anilist_id IN (SELECT anilist_id FROM _cgrp
    GROUP BY anilist_id
    HAVING count(*) FILTER (WHERE is_owner) = 1
       AND count(*) FILTER (WHERE ext_confirms AND NOT is_owner) = 0);

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(DISTINCT anilist_id) INTO n FROM _cfix;
  RAISE NOTICE '(d) shared anilist_id groups decided = %', n;
  SELECT count(*) INTO n FROM _cfix;
  RAISE NOTICE '(d) character.anilist_id cleared on the non-owner rows = %', n;
  SELECT count(DISTINCT anilist_id) INTO n FROM _cgrp
  WHERE anilist_id NOT IN (SELECT anilist_id FROM _cfix);
  RAISE NOTICE '(d) REPORT shared anilist_id groups undecidable (not touched) = %', n;
END $$;

UPDATE character c SET anilist_id = NULL
FROM _cfix f WHERE c.mal_id = f.mal_id AND c.anilist_id = f.anilist_id;

-- ======================================= (e) synthetic songs -> real twin
-- Normalised title: lowercase, parentheticals and ～…～ / ~…~ spans removed,
-- macrons folded, ou/oo/wo -> o, whitespace removed.
CREATE TEMP TABLE _snorm ON COMMIT DROP AS
SELECT am.anime_id, m.id, m.type, (m.id >= 1000000000) AS synthetic,
  regexp_replace(
    regexp_replace(
      translate(
        regexp_replace(regexp_replace(lower(coalesce(m.title, '')),
          '\([^)]*\)|（[^）]*）', '', 'g'), '[～~][^～~]*[～~]', '', 'g'),
        'āīūēō', 'aiueo'),
      'ou|oo|wo', 'o', 'g'),
    '\s+', '', 'g') AS k
FROM music m JOIN anime_music am ON am.music_id = m.id
WHERE am.anime_id NOT BETWEEN 999000000 AND 999999999;
CREATE INDEX ON _snorm (anime_id, type, k);

CREATE TEMP TABLE _mmap (loser int PRIMARY KEY, survivor int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _mmap
SELECT s.id, min(r.id)
FROM _snorm s
JOIN _snorm r ON r.anime_id = s.anime_id AND r.type = s.type AND r.k = s.k
  AND NOT r.synthetic
WHERE s.synthetic AND s.k <> ''
GROUP BY s.id
HAVING count(DISTINCT r.id) = 1;
ANALYZE _mmap;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _mmap;
  RAISE NOTICE '(e) music: synthetic songs to merge into their real twin = %', n;

  UPDATE music r SET
    album = coalesce(r.album, f.album),
    duration = coalesce(r.duration, f.duration),
    release_date = coalesce(r.release_date, f.release_date),
    lyrics = coalesce(r.lyrics, f.lyrics), source = coalesce(r.source, f.source)
  FROM (SELECT m.survivor,
      (array_agg(s.album ORDER BY s.id) FILTER (WHERE s.album IS NOT NULL))[1] AS album,
      (array_agg(s.duration ORDER BY s.id) FILTER (WHERE s.duration IS NOT NULL))[1] AS duration,
      (array_agg(s.release_date ORDER BY s.id) FILTER (WHERE s.release_date IS NOT NULL))[1] AS release_date,
      (array_agg(s.lyrics ORDER BY s.id) FILTER (WHERE s.lyrics IS NOT NULL))[1] AS lyrics,
      (array_agg(s.source ORDER BY s.id) FILTER (WHERE s.source IS NOT NULL))[1] AS source
    FROM _mmap m JOIN music s ON s.id = m.loser GROUP BY m.survivor) f
  WHERE r.id = f.survivor AND (
    (r.album IS NULL AND f.album IS NOT NULL)
    OR (r.duration IS NULL AND f.duration IS NOT NULL)
    OR (r.release_date IS NULL AND f.release_date IS NOT NULL)
    OR (r.lyrics IS NULL AND f.lyrics IS NOT NULL)
    OR (r.source IS NULL AND f.source IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) music: survivors with filled columns = %', n;

  -- Survivor link: fill a NULL sequence / episodes (never overwrite).
  UPDATE anime_music r SET
    sequence = coalesce(r.sequence, f.sequence),
    episodes = CASE WHEN nullif(trim(r.episodes), '') IS NULL
      THEN f.episodes ELSE r.episodes END
  FROM (SELECT m.survivor, a.anime_id,
      (array_agg(a.sequence ORDER BY a.music_id)
        FILTER (WHERE a.sequence IS NOT NULL))[1] AS sequence,
      (array_agg(a.episodes ORDER BY length(a.episodes) DESC, a.music_id)
        FILTER (WHERE nullif(trim(a.episodes), '') IS NOT NULL))[1] AS episodes
    FROM _mmap m JOIN anime_music a ON a.music_id = m.loser
    GROUP BY m.survivor, a.anime_id) f
  WHERE r.music_id = f.survivor AND r.anime_id = f.anime_id AND (
    (r.sequence IS NULL AND f.sequence IS NOT NULL)
    OR (nullif(trim(r.episodes), '') IS NULL AND f.episodes IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) anime_music: survivor links filled = %', n;

  INSERT INTO anime_music (anime_id, music_id, sequence, episodes)
  SELECT s.anime_id, m.survivor, s.sequence, s.episodes
  FROM anime_music s JOIN _mmap m ON m.loser = s.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) anime_music: links repointed = %', n;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT m.survivor, a.artist_id FROM music_artist a
  JOIN _mmap m ON m.loser = a.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) music_artist: rows copied (union of artists) = %', n;

  INSERT INTO music_stream (music_id, provider, url, external_id, country)
  SELECT m.survivor, t.provider, t.url, t.external_id, t.country
  FROM music_stream t JOIN _mmap m ON m.loser = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) music_stream: rows copied = %', n;

  INSERT INTO music_media (music_id, media_type, src, size, source, priority)
  SELECT m.survivor, t.media_type, t.src, t.size, t.source, t.priority
  FROM music_media t JOIN _mmap m ON m.loser = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) music_media: rows copied = %', n;

  -- version_id is globally unique and music_resolution hangs off it: rows
  -- move as they are, `version` renumbered after the survivor's own.
  -- (music_resolution.song_id is not music.id: untouched.)
  UPDATE music_version v SET music_id = x.survivor, version = x.nv
  FROM (SELECT mv.id, m.survivor,
      coalesce((SELECT max(s.version) FROM music_version s
        WHERE s.music_id = m.survivor), 0)
        + row_number() OVER (PARTITION BY m.survivor
            ORDER BY m.loser, mv.version, mv.id) AS nv
    FROM music_version mv JOIN _mmap m ON m.loser = mv.music_id) x
  WHERE v.id = x.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) music_version: rows moved = %', n;

  DELETE FROM music s USING _mmap m WHERE s.id = m.loser;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) music: synthetic songs merged and deleted = %', n;
END $$;

-- ================================== (f) aired_to cut short on finished anime
-- aired_to = aired_from (year/start-only artefact) or day 1 of a month while
-- dated episodes run past it by > 31 days -> latest episode date (UTC).
-- Guards (a late DVD/release date is not an airing end): (1) the earliest
-- dated episode is within 31 days of aired_from, or aired_from is day 1 of a
-- month (partial date); (2) the dated episodes do not all share one date
-- unless the anime has exactly 1 episode; (3) a Jan 1 aired_from (year-only)
-- keeps the new aired_to within that year + 1. Excluded cases are left to
-- 08(d), which nulls episode dates > 31 days outside the range.
CREATE TEMP TABLE _fto ON COMMIT DROP AS
SELECT a.mal_id, m.last_aired
FROM anime a
JOIN (SELECT e.anime_id, max(e.aired::date) AS last_aired,
        min(e.aired::date) AS first_aired,
        count(DISTINCT e.aired::date) AS n_dates
      FROM episode e WHERE e.aired ~ '^\d{4}-\d{2}-\d{2}$'
      GROUP BY e.anime_id) m ON m.anime_id = a.mal_id
WHERE a.status = 'Finished Airing'
  AND a.aired_to IS NOT NULL
  AND a.aired_from IS NOT NULL
  AND a.mal_id NOT BETWEEN 999000000 AND 999999999
  AND (a.aired_to = a.aired_from
    OR extract(day FROM a.aired_to AT TIME ZONE 'UTC') = 1)
  AND m.last_aired > (a.aired_to AT TIME ZONE 'UTC')::date + 31
  AND (abs(m.first_aired - (a.aired_from AT TIME ZONE 'UTC')::date) <= 31
    OR extract(day FROM a.aired_from AT TIME ZONE 'UTC') = 1)
  AND (m.n_dates > 1 OR a.episodes = 1)
  AND (NOT (a.aired_from AT TIME ZONE 'UTC' =
            date_trunc('year', a.aired_from AT TIME ZONE 'UTC'))
    OR extract(year FROM m.last_aired)
       <= extract(year FROM a.aired_from AT TIME ZONE 'UTC') + 1);

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _fto;
  RAISE NOTICE '(f) finished anime with aired_to before the last dated episode (-> latest episode date) = %', n;
END $$;

UPDATE anime a
SET aired_to = f.last_aired::timestamp AT TIME ZONE 'UTC'
FROM _fto f WHERE a.mal_id = f.mal_id;

COMMIT;
