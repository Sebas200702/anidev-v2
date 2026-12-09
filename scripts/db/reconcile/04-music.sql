-- 04-music.sql — merge real-vs-real duplicate songs (spec S6, task T4b).
-- Scope: two MAL songs (id < 1e9) linked to the SAME anime with the same
-- lower(trim(title)) and the same type are one entry scraped twice. They are
-- merged only when they are provably compatible:
--   * sequence: equal, or at most one side has it;
--   * episodes: missing on a side, or one episode set contains the other
--     ("eps 1-13" = "1-13" = "1,2-13"); unparsable text must be equal;
--   * artists: one side's artist set contains the other's (empty counts);
--   * album / duration / release_date / lyrics: never two different values.
-- Only whole cliques merge: every row of the cluster is compatible with every
-- other one and with no outsider. Anything else (legit reuse at another
-- sequence/episode range, cover versions with other artists, rows compatible
-- with two incompatible rows) is left untouched. Sequences are never
-- renumbered; a NULL sequence/episodes on the survivor is filled from the
-- merged rows. Songs linked to more than one anime are never touched.
-- music_resolution.song_id is a legacy external id (not music.id): untouched.
-- Survivor: most data (artists, streams, media, versions, filled columns),
-- ties -> lowest id. Child tables cascade on delete, so children are copied
-- to the survivor first. One transaction, idempotent, NOTICE counts. Fixtures
-- (anime/music ids 999000000..999999999) are never touched (S9).
\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE _c ON COMMIT DROP AS
SELECT am.anime_id, m.id, lower(trim(m.title)) AS k, m.type, am.sequence,
  nullif(regexp_replace(lower(coalesce(am.episodes, '')),
    '\m(episodes?|eps?)\M\.?|\s', '', 'g'), '') AS en,
  coalesce((SELECT array_agg(artist_id ORDER BY artist_id)
    FROM music_artist WHERE music_id = m.id), '{}'::int[]) AS arts,
  m.album, m.duration, m.release_date, m.lyrics, m.source, am.episodes
FROM anime_music am JOIN music m ON m.id = am.music_id
WHERE am.anime_id NOT BETWEEN 999000000 AND 999999999
  AND m.id < 999000000 AND nullif(trim(m.title), '') IS NOT NULL
  AND (SELECT count(*) FROM anime_music x WHERE x.music_id = m.id) = 1;
DELETE FROM _c c WHERE (SELECT count(*) FROM _c d
  WHERE d.anime_id = c.anime_id AND d.k = c.k AND d.type = c.type) < 2;
ALTER TABLE _c ADD COLUMN ok boolean, ADD COLUMN eps int[];
UPDATE _c SET ok = en ~ '^\d{1,5}(-\d{1,5})?(,\d{1,5}(-\d{1,5})?)*$';
UPDATE _c SET eps = ARRAY(SELECT DISTINCT g FROM unnest(string_to_array(en, ',')) t(tok),
  generate_series(split_part(tok, '-', 1)::int,
    coalesce(nullif(split_part(tok, '-', 2), ''), tok)::int) g)
WHERE ok;
UPDATE _c SET ok = false WHERE ok AND eps = '{}';
CREATE UNIQUE INDEX ON _c (id);

-- Compatible pairs (both directions).
CREATE TEMP TABLE _p ON COMMIT DROP AS
SELECT a.id AS x, b.id AS y FROM _c a JOIN _c b
  ON b.anime_id = a.anime_id AND b.k = a.k AND b.type = a.type AND b.id <> a.id
WHERE (a.sequence IS NULL OR b.sequence IS NULL OR a.sequence = b.sequence)
  AND (a.en IS NULL OR b.en IS NULL
    OR (a.ok AND b.ok AND (a.eps <@ b.eps OR b.eps <@ a.eps))
    OR (NOT (a.ok AND b.ok) AND a.en = b.en))
  AND (a.arts <@ b.arts OR b.arts <@ a.arts)
  AND (a.album IS NULL OR b.album IS NULL OR a.album = b.album)
  AND (a.duration IS NULL OR b.duration IS NULL OR a.duration = b.duration)
  AND (a.release_date IS NULL OR b.release_date IS NULL
    OR a.release_date = b.release_date)
  AND (a.lyrics IS NULL OR b.lyrics IS NULL OR a.lyrics = b.lyrics);

-- Closed neighbourhood per row; a clean clique = rows sharing the same
-- neighbourhood K where exactly |K| rows carry it.
CREATE TEMP TABLE _nb ON COMMIT DROP AS
SELECT id, (SELECT array_agg(v ORDER BY v) FROM (
    SELECT c.id AS v UNION SELECT p.y FROM _p p WHERE p.x = c.id) s) AS nb
FROM _c c;
CREATE TEMP TABLE _cl ON COMMIT DROP AS
SELECT id, nb FROM _nb n WHERE cardinality(nb) > 1
  AND (SELECT count(*) FROM _nb o WHERE o.nb = n.nb) = cardinality(n.nb);

-- Survivor: most data, then lowest id.
CREATE TEMP TABLE _map (loser int PRIMARY KEY, survivor int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _map
WITH sc AS (
  SELECT l.id, l.nb, cardinality(c.arts)
    + (SELECT count(*) FROM music_stream WHERE music_id = l.id)
    + (SELECT count(*) FROM music_media WHERE music_id = l.id)
    + (SELECT count(*) FROM music_version WHERE music_id = l.id)
    + (c.album IS NOT NULL)::int + (c.duration IS NOT NULL)::int
    + (c.release_date IS NOT NULL)::int + (c.lyrics IS NOT NULL)::int
    + (c.source IS NOT NULL)::int + (c.sequence IS NOT NULL)::int
    + (c.en IS NOT NULL)::int AS score
  FROM _cl l JOIN _c c ON c.id = l.id),
sv AS (SELECT DISTINCT ON (nb) nb, id AS survivor FROM sc
       ORDER BY nb, score DESC, id)
SELECT sc.id, sv.survivor FROM sc JOIN sv USING (nb) WHERE sc.id <> sv.survivor;
ANALYZE _map;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM (SELECT anime_id, k, type FROM _c
    GROUP BY 1, 2, 3) t;
  RAISE NOTICE 'candidate groups (same anime/title/type, single-anime songs) = %', n;
  SELECT count(DISTINCT survivor) INTO n FROM _map;
  RAISE NOTICE 'clean clusters to merge = %', n;
  SELECT count(*) INTO n FROM _c WHERE id NOT IN (SELECT id FROM _cl);
  RAISE NOTICE 'songs left untouched (incompatible / ambiguous) = %', n;

  UPDATE music r SET
    album = coalesce(r.album, f.album), duration = coalesce(r.duration, f.duration),
    release_date = coalesce(r.release_date, f.release_date),
    lyrics = coalesce(r.lyrics, f.lyrics), source = coalesce(r.source, f.source)
  FROM (SELECT m.survivor,
      (array_agg(s.album ORDER BY s.id) FILTER (WHERE s.album IS NOT NULL))[1] AS album,
      (array_agg(s.duration ORDER BY s.id) FILTER (WHERE s.duration IS NOT NULL))[1] AS duration,
      (array_agg(s.release_date ORDER BY s.id) FILTER (WHERE s.release_date IS NOT NULL))[1] AS release_date,
      (array_agg(s.lyrics ORDER BY s.id) FILTER (WHERE s.lyrics IS NOT NULL))[1] AS lyrics,
      (array_agg(s.source ORDER BY s.id) FILTER (WHERE s.source IS NOT NULL))[1] AS source
    FROM _map m JOIN music s ON s.id = m.loser GROUP BY m.survivor) f
  WHERE r.id = f.survivor AND (
    (r.album IS NULL AND f.album IS NOT NULL) OR (r.duration IS NULL AND f.duration IS NOT NULL)
    OR (r.release_date IS NULL AND f.release_date IS NOT NULL)
    OR (r.lyrics IS NULL AND f.lyrics IS NOT NULL) OR (r.source IS NULL AND f.source IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music: survivors with filled columns = %', n;

  -- Survivor link: fill NULL sequence / episodes (never overwrite).
  UPDATE anime_music r SET
    sequence = coalesce(r.sequence, f.sequence), episodes = coalesce(r.episodes, f.episodes)
  FROM (SELECT m.survivor, (array_agg(a.sequence ORDER BY a.music_id)
        FILTER (WHERE a.sequence IS NOT NULL))[1] AS sequence,
      (array_agg(a.episodes ORDER BY length(a.episodes) DESC, a.music_id)
        FILTER (WHERE nullif(trim(a.episodes), '') IS NOT NULL))[1] AS episodes
    FROM _map m JOIN anime_music a ON a.music_id = m.loser GROUP BY m.survivor) f
  WHERE r.music_id = f.survivor AND (
    (r.sequence IS NULL AND f.sequence IS NOT NULL)
    OR (nullif(trim(r.episodes), '') IS NULL AND f.episodes IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_music: survivor links filled = %', n;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT m.survivor, a.artist_id FROM music_artist a
  JOIN _map m ON m.loser = a.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_artist: rows copied = %', n;

  INSERT INTO music_stream (music_id, provider, url, external_id, country)
  SELECT m.survivor, t.provider, t.url, t.external_id, t.country
  FROM music_stream t JOIN _map m ON m.loser = t.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_stream: rows copied = %', n;

  INSERT INTO music_media (music_id, media_type, src, size, source, priority)
  SELECT m.survivor, t.media_type, t.src, t.size, t.source, t.priority
  FROM music_media t JOIN _map m ON m.loser = t.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_media: rows copied = %', n;

  -- version_id is globally unique and music_resolution hangs off it: rows
  -- move as they are, with `version` renumbered after the survivor's own.
  UPDATE music_version v SET music_id = x.survivor, version = x.nv
  FROM (SELECT mv.id, m.survivor,
      coalesce((SELECT max(s.version) FROM music_version s
        WHERE s.music_id = m.survivor), 0)
        + row_number() OVER (PARTITION BY m.survivor
            ORDER BY m.loser, mv.version, mv.id) AS nv
    FROM music_version mv JOIN _map m ON m.loser = mv.music_id) x
  WHERE v.id = x.id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_version: rows moved = %', n;

  -- The loser's only anime link cascades away; the survivor link exists.
  DELETE FROM music s USING _map m WHERE s.id = m.loser;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music: duplicate songs merged and deleted = %', n;
END $$;

COMMIT;
