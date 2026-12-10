-- 05-manual.sql — manual cases decided by the maintainer (spec S10, task T9c).
-- Applies ONLY the five rules approved in odd/tasks/data-reconciliation.md
-- (L16); everything else the manual-cases report lists stays untouched.
--   1. synthetic characters with several real MAL twins -> merged into the
--      candidate whose mal_id = anilist_id, else the one with most
--      anime+manga links, ties -> lowest id. The MAL-vs-MAL pair itself is
--      NOT merged.
--   2. synthetic song 1301485709 -> merged into 5408 (guarded by ids + title).
--   3. real songs repeated under one anime + title + type whose group has at
--      most one sequenced song (all-NULL groups, one-sequenced-plus-NULL
--      groups) fold into one survivor; the groups where several songs share a
--      sequence and are exact twins merge per sequence (see below). Groups
--      with several distinct sequences keep their sequenced songs.
--   4. relation rows of type 'Other' are deleted when the same (source,
--      target) pair also holds a specific type (anime and manga).
--   5. pairs holding BOTH Prequel and Sequel in the same direction are
--      oriented by date; undecidable pairs (NULL or equal dates) stay.
-- One transaction, idempotent (a second run changes 0 rows), per-rule counts
-- as NOTICEs. Fixture rows (ids 999000000..999999999) are never touched (S9).
-- Run 01..04 first. Run with ON_ERROR_STOP and capture stderr (NOTICEs).
-- Same mechanics as 02-entities.sql: child tables cascade on delete, so each
-- merge COPIES what the survivor lacks first and only then deletes the loser.
-- music_resolution.song_id is a legacy external id (not music.id): untouched.
\set ON_ERROR_STOP on
BEGIN;

-- ============================================== rule 1: characters
-- Candidates are the real, non-fixture rows sharing the synthetic anilist_id.
-- Only synthetic rows with >= 2 candidates are in scope (02 merges the rest).
CREATE TEMP TABLE _char_map (sid int PRIMARY KEY, rid int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _char_map
WITH real AS (
  SELECT anilist_id, array_agg(mal_id) AS ids FROM character
  WHERE anilist_id IS NOT NULL AND mal_id < 1000000000
    AND mal_id NOT BETWEEN 999000000 AND 999999999
  GROUP BY anilist_id HAVING count(*) >= 2)
SELECT DISTINCT ON (s.mal_id) s.mal_id, c.mal_id
FROM character s
JOIN real r ON r.anilist_id = s.anilist_id
JOIN character c ON c.mal_id = ANY (r.ids)
WHERE s.mal_id >= 1000000000
ORDER BY s.mal_id,
  (c.mal_id = s.anilist_id) DESC,
  (SELECT count(*) FROM anime_character WHERE character_id = c.mal_id)
    + (SELECT count(*) FROM manga_character WHERE character_id = c.mal_id)
    DESC,
  c.mal_id;
ANALYZE _char_map;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _char_map;
  RAISE NOTICE 'rule 1 character: synthetic rows to merge (several real twins) = %', n;
  SELECT count(*) INTO n FROM _char_map m
  WHERE m.rid = (SELECT anilist_id FROM character WHERE mal_id = m.sid);
  RAISE NOTICE 'rule 1 character: ... chosen by mal_id = anilist_id = %', n;

  -- Fill the survivor's NULL / empty columns from the synthetic rows.
  WITH agg AS (
    SELECT m.rid,
      (array_agg(s.name_kanji ORDER BY s.mal_id)
        FILTER (WHERE trim(s.name_kanji) <> ''))[1] AS name_kanji,
      (array_agg(s.about ORDER BY s.mal_id)
        FILTER (WHERE trim(s.about) <> ''))[1] AS about,
      (array_agg(s.gender ORDER BY s.mal_id)
        FILTER (WHERE trim(s.gender) <> ''))[1] AS gender,
      (array_agg(s.date_of_birth ORDER BY s.mal_id)
        FILTER (WHERE s.date_of_birth IS NOT NULL))[1] AS date_of_birth,
      (array_agg(s.blood_type ORDER BY s.mal_id)
        FILTER (WHERE trim(s.blood_type) <> ''))[1] AS blood_type,
      (array_agg(s.height ORDER BY s.mal_id)
        FILTER (WHERE s.height IS NOT NULL))[1] AS height,
      (array_agg(s.weight ORDER BY s.mal_id)
        FILTER (WHERE s.weight IS NOT NULL))[1] AS weight,
      (array_agg(s.age ORDER BY s.mal_id)
        FILTER (WHERE trim(s.age) <> ''))[1] AS age,
      max(s.favorites) AS favorites
    FROM _char_map m JOIN character s ON s.mal_id = m.sid
    GROUP BY m.rid)
  UPDATE character r SET
    name_kanji = CASE WHEN trim(coalesce(r.name_kanji, '')) = ''
      THEN coalesce(a.name_kanji, r.name_kanji) ELSE r.name_kanji END,
    about = CASE WHEN trim(coalesce(r.about, '')) = ''
      THEN coalesce(a.about, r.about) ELSE r.about END,
    gender = CASE WHEN trim(coalesce(r.gender, '')) = ''
      THEN coalesce(a.gender, r.gender) ELSE r.gender END,
    date_of_birth = coalesce(r.date_of_birth, a.date_of_birth),
    blood_type = CASE WHEN trim(coalesce(r.blood_type, '')) = ''
      THEN coalesce(a.blood_type, r.blood_type) ELSE r.blood_type END,
    height = coalesce(r.height, a.height),
    weight = coalesce(r.weight, a.weight),
    age = CASE WHEN trim(coalesce(r.age, '')) = ''
      THEN coalesce(a.age, r.age) ELSE r.age END,
    favorites = coalesce(r.favorites, a.favorites)
  FROM agg a WHERE a.rid = r.mal_id
    AND (  (trim(coalesce(r.name_kanji, '')) = '' AND a.name_kanji IS NOT NULL)
        OR (trim(coalesce(r.about, '')) = '' AND a.about IS NOT NULL)
        OR (trim(coalesce(r.gender, '')) = '' AND a.gender IS NOT NULL)
        OR (r.date_of_birth IS NULL AND a.date_of_birth IS NOT NULL)
        OR (trim(coalesce(r.blood_type, '')) = '' AND a.blood_type IS NOT NULL)
        OR (r.height IS NULL AND a.height IS NOT NULL)
        OR (r.weight IS NULL AND a.weight IS NOT NULL)
        OR (trim(coalesce(r.age, '')) = '' AND a.age IS NOT NULL)
        OR (r.favorites IS NULL AND a.favorites IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 character: survivors with filled columns = %', n;

  -- Appearances: the survivor's existing role wins; no second role row for
  -- the same (title, character). Among synthetic rows Main < Supporting.
  INSERT INTO anime_character (anime_id, character_id, role)
  SELECT DISTINCT ON (a.anime_id, m.rid) a.anime_id, m.rid, a.role
  FROM anime_character a JOIN _char_map m ON m.sid = a.character_id
  WHERE NOT EXISTS (SELECT 1 FROM anime_character x
    WHERE x.anime_id = a.anime_id AND x.character_id = m.rid)
  ORDER BY a.anime_id, m.rid,
    CASE a.role WHEN 'Main' THEN 1 WHEN 'Supporting' THEN 2 ELSE 3 END;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 anime_character: rows repointed = %', n;

  INSERT INTO manga_character (manga_id, character_id, role)
  SELECT DISTINCT ON (a.manga_id, m.rid) a.manga_id, m.rid, a.role
  FROM manga_character a JOIN _char_map m ON m.sid = a.character_id
  WHERE NOT EXISTS (SELECT 1 FROM manga_character x
    WHERE x.manga_id = a.manga_id AND x.character_id = m.rid)
  ORDER BY a.manga_id, m.rid,
    CASE a.role WHEN 'Main' THEN 1 WHEN 'Supporting' THEN 2 ELSE 3 END;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 manga_character: rows repointed = %', n;

  INSERT INTO character_voice_actor (character_id, staff_id, language)
  SELECT m.rid, v.staff_id, v.language
  FROM character_voice_actor v JOIN _char_map m ON m.sid = v.character_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 character_voice_actor: rows repointed = %', n;

  INSERT INTO character_nickname (character_id, nickname)
  SELECT m.rid, c.nickname
  FROM character_nickname c JOIN _char_map m ON m.sid = c.character_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 character_nickname: rows repointed = %', n;

  INSERT INTO character_media
    (character_id, media_type, src, size, source, priority)
  SELECT m.rid, c.media_type, c.src, c.size, c.source, c.priority
  FROM character_media c JOIN _char_map m ON m.sid = c.character_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 character_media: rows repointed = %', n;

  DELETE FROM character c USING _char_map m WHERE c.mal_id = m.sid;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 1 character: synthetic rows merged and deleted = %', n;
END $$;

-- ================================================= music merge map
-- One map (loser -> survivor, rule) feeds a single merge block below.
CREATE TEMP TABLE _mmap (loser int PRIMARY KEY, survivor int NOT NULL,
  rule int NOT NULL) ON COMMIT DROP;

-- Rule 2: the synthetic ED 1301485709 -> 5408, same anime 16005. The
-- other candidate (5406) has a different title; ids + titles + type guard.
INSERT INTO _mmap
SELECT s.id, r.id, 2
FROM music s, music r
WHERE s.id = 1301485709 AND r.id = 5408
  AND s.type = 'ED' AND r.type = 'ED'
  AND lower(trim(s.title)) = 'darkness night hinomiya arrange ver.'
  AND lower(trim(r.title)) = 'darkness night (hinomiya arrange ver.)'
  AND EXISTS (SELECT 1 FROM anime_music a WHERE a.music_id = s.id
              AND a.anime_id = 16005)
  AND EXISTS (SELECT 1 FROM anime_music a WHERE a.music_id = r.id
              AND a.anime_id = 16005);

-- Rule 3: same classification as manual-cases/03-music-groups.sql.
CREATE TEMP TABLE _g ON COMMIT DROP AS
SELECT am.anime_id, lower(trim(m.title)) AS k, m.type, m.id, am.sequence,
  am.episodes,
  nullif(regexp_replace(lower(coalesce(am.episodes, '')),
    '\m(episodes?|eps?)\M\.?|\s', '', 'g'), '') AS en,
  coalesce((SELECT array_agg(artist_id ORDER BY artist_id)
    FROM music_artist WHERE music_id = m.id), '{}'::int[]) AS arts,
  m.album, m.duration, m.release_date, m.lyrics, m.source
FROM anime_music am JOIN music m ON m.id = am.music_id
WHERE nullif(trim(m.title), '') IS NOT NULL;
-- Keep only groups of 2+ distinct songs, then drop any group touching a
-- fixture (computed once, joined, so the scans stay linear).
DELETE FROM _g g USING (
  SELECT anime_id, k, type FROM _g GROUP BY 1, 2, 3
  HAVING count(DISTINCT id) < 2
     OR bool_or(anime_id BETWEEN 999000000 AND 999999999
             OR id BETWEEN 999000000 AND 999999999)) x
WHERE x.anime_id = g.anime_id AND x.k = g.k AND x.type = g.type;
CREATE INDEX ON _g (anime_id, k, type);
ANALYZE _g;
ALTER TABLE _g ADD COLUMN twin boolean, ADD COLUMN cls text, ADD COLUMN cl int,
  ADD COLUMN score int;
UPDATE _g a SET twin = EXISTS (SELECT 1 FROM _g b
  WHERE b.anime_id = a.anime_id AND b.k = a.k AND b.type = a.type
    AND b.id <> a.id AND a.sequence = b.sequence AND a.arts = b.arts
    AND a.en IS NOT DISTINCT FROM b.en);
UPDATE _g g SET cls = c.cls
FROM (SELECT anime_id, k, type,
    CASE WHEN count(sequence) = 0 THEN 'all_null'
         WHEN count(sequence) = 1 THEN 'one_sequenced'
         WHEN count(DISTINCT sequence) < count(sequence) AND bool_or(twin)
           THEN 'exact_twins'
         ELSE 'skip' END AS cls
  FROM _g GROUP BY 1, 2, 3) c
WHERE g.anime_id = c.anime_id AND g.k = c.k AND g.type = c.type;
DELETE FROM _g WHERE cls = 'skip';
-- Cluster: the whole group, except exact-twin groups, which merge per
-- sequence; their NULL-sequence fragments join only when the group has a
-- single sequence (otherwise it is unknown which song they belong to).
UPDATE _g g SET cl = CASE
  WHEN g.cls <> 'exact_twins' THEN 0
  WHEN g.sequence IS NOT NULL THEN g.sequence
  ELSE (SELECT CASE WHEN count(DISTINCT x.sequence) = 1 THEN min(x.sequence) END
        FROM _g x WHERE x.anime_id = g.anime_id AND x.k = g.k
          AND x.type = g.type) END;
UPDATE _g SET score = cardinality(arts)
  + (SELECT count(*) FROM music_stream WHERE music_id = _g.id)
  + (SELECT count(*) FROM music_media WHERE music_id = _g.id)
  + (SELECT count(*) FROM music_version WHERE music_id = _g.id)
  + (album IS NOT NULL)::int + (duration IS NOT NULL)::int
  + (release_date IS NOT NULL)::int + (lyrics IS NOT NULL)::int
  + (source IS NOT NULL)::int + (en IS NOT NULL)::int;
CREATE TEMP TABLE _clu ON COMMIT DROP AS
SELECT anime_id, k, type, cl, id, sequence, score, cls
FROM _g WHERE cl IS NOT NULL;
-- A song linked to several groups/clusters (or already used by rule 2) is
-- ambiguous: every cluster it belongs to is skipped.
CREATE TEMP TABLE _bad ON COMMIT DROP AS
SELECT DISTINCT c.anime_id, c.k, c.type, c.cl FROM _clu c
WHERE c.id IN (SELECT id FROM _clu GROUP BY id
               HAVING count(DISTINCT (anime_id, k, type, cl)) > 1)
   OR c.id IN (SELECT loser FROM _mmap UNION SELECT survivor FROM _mmap);
DELETE FROM _clu c USING _bad b
WHERE c.anime_id = b.anime_id AND c.k = b.k AND c.type = b.type
  AND c.cl = b.cl;
DELETE FROM _clu c USING (
  SELECT anime_id, k, type, cl FROM _clu GROUP BY 1, 2, 3, 4
  HAVING count(*) < 2) x
WHERE x.anime_id = c.anime_id AND x.k = c.k AND x.type = c.type
  AND x.cl = c.cl;

-- Survivor: a sequenced song, then the one with most data, then lowest id.
INSERT INTO _mmap
SELECT c.id, s.survivor, 3 FROM _clu c
JOIN (SELECT DISTINCT ON (anime_id, k, type, cl) anime_id, k, type, cl,
        id AS survivor
      FROM _clu ORDER BY anime_id, k, type, cl,
        (sequence IS NOT NULL) DESC, score DESC, id) s
  ON s.anime_id = c.anime_id AND s.k = c.k AND s.type = c.type
  AND s.cl = c.cl
WHERE c.id <> s.survivor;
ANALYZE _mmap;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _mmap WHERE rule = 2;
  RAISE NOTICE 'rule 2 music: synthetic song to merge = %', n;
  SELECT count(DISTINCT (anime_id, k, type)) INTO n FROM _clu
    WHERE cls = 'all_null';
  RAISE NOTICE 'rule 3 music: all-NULL-sequence groups to fold = %', n;
  SELECT count(DISTINCT (anime_id, k, type)) INTO n FROM _clu
    WHERE cls = 'one_sequenced';
  RAISE NOTICE 'rule 3 music: one-sequenced-plus-NULL groups to fold = %', n;
  SELECT count(DISTINCT (anime_id, k, type)) INTO n FROM _clu
    WHERE cls = 'exact_twins';
  RAISE NOTICE 'rule 3 music: exact-twin groups to merge per sequence = %', n;
  SELECT count(*) INTO n FROM (SELECT DISTINCT anime_id, k, type, cl FROM _bad) t;
  RAISE NOTICE 'rule 3 music: clusters SKIPPED (song shared across clusters) = %', n;
  SELECT count(*) INTO n FROM _g g WHERE g.cls = 'exact_twins'
    AND g.cl IS NULL;
  RAISE NOTICE 'rule 3 music: exact-twin NULL fragments left (several sequences) = %', n;
  SELECT count(*) INTO n FROM _mmap WHERE rule = 3;
  RAISE NOTICE 'rule 3 music: songs to fold into a survivor = %', n;
END $$;

-- ====================================================== music merge
DO $$
DECLARE n bigint;
BEGIN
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
  RAISE NOTICE 'music: survivors with filled columns = %', n;

  -- Survivor link: fill a NULL sequence / episodes from the merged songs'
  -- links of the same anime (never overwrite).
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
  RAISE NOTICE 'anime_music: survivor links filled = %', n;

  -- Links to anime the survivor does not have yet move over.
  INSERT INTO anime_music (anime_id, music_id, sequence, episodes)
  SELECT s.anime_id, m.survivor, s.sequence, s.episodes
  FROM anime_music s JOIN _mmap m ON m.loser = s.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_music: links repointed = %', n;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT m.survivor, a.artist_id FROM music_artist a
  JOIN _mmap m ON m.loser = a.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_artist: rows copied (union of artists) = %', n;

  INSERT INTO music_stream (music_id, provider, url, external_id, country)
  SELECT m.survivor, t.provider, t.url, t.external_id, t.country
  FROM music_stream t JOIN _mmap m ON m.loser = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_stream: rows copied = %', n;

  INSERT INTO music_media (music_id, media_type, src, size, source, priority)
  SELECT m.survivor, t.media_type, t.src, t.size, t.source, t.priority
  FROM music_media t JOIN _mmap m ON m.loser = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_media: rows copied = %', n;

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
  RAISE NOTICE 'music_version: rows moved = %', n;

  DELETE FROM music s USING _mmap m WHERE s.id = m.loser AND m.rule = 2;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 2 music: synthetic songs merged and deleted = %', n;
  DELETE FROM music s USING _mmap m WHERE s.id = m.loser AND m.rule = 3;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 3 music: songs folded and deleted = %', n;
END $$;

-- ================================================ rule 4: Other
DO $$
DECLARE n bigint;
BEGIN
  DELETE FROM anime_relation r
  WHERE r.relation_type = 'Other'
    AND r.anime_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_anime_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM anime_relation s
      WHERE s.anime_id = r.anime_id AND s.related_anime_id = r.related_anime_id
        AND s.relation_type <> 'Other');
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 4 anime_relation: redundant Other rows deleted = %', n;

  DELETE FROM manga_relation r
  WHERE r.relation_type = 'Other'
    AND r.manga_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_manga_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM manga_relation s
      WHERE s.manga_id = r.manga_id AND s.related_manga_id = r.related_manga_id
        AND s.relation_type <> 'Other');
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 4 manga_relation: redundant Other rows deleted = %', n;
END $$;

-- ========================================== rule 5: Prequel/Sequel
-- MAL semantics, checked on the consistent rows of this database: a row
-- (a, b, 'Sequel') means b comes AFTER a (related.aired_from > own on 5,218
-- anime rows vs 310 the other way; manga likewise on published_from) and
-- (a, b, 'Prequel') means b comes BEFORE a. For a pair holding both in the
-- same direction the row contradicting the chronology is deleted. NULL or
-- equal dates leave the pair untouched.
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM (SELECT 1 FROM anime_relation
    GROUP BY anime_id, related_anime_id
    HAVING bool_or(relation_type = 'Prequel')
       AND bool_or(relation_type = 'Sequel')) t;
  RAISE NOTICE 'rule 5 anime_relation: contradictory pairs before = %', n;
  DELETE FROM anime_relation r USING anime a, anime b
  WHERE a.mal_id = r.anime_id AND b.mal_id = r.related_anime_id
    AND a.aired_from IS NOT NULL AND b.aired_from IS NOT NULL
    AND a.aired_from <> b.aired_from
    AND r.anime_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_anime_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM anime_relation p
      WHERE p.anime_id = r.anime_id AND p.related_anime_id = r.related_anime_id
        AND p.relation_type = 'Prequel')
    AND EXISTS (SELECT 1 FROM anime_relation q
      WHERE q.anime_id = r.anime_id AND q.related_anime_id = r.related_anime_id
        AND q.relation_type = 'Sequel')
    AND ((r.relation_type = 'Prequel' AND b.aired_from > a.aired_from)
      OR (r.relation_type = 'Sequel' AND b.aired_from < a.aired_from));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 5 anime_relation: inconsistent rows deleted = %', n;
  SELECT count(*) INTO n FROM (SELECT 1 FROM anime_relation
    GROUP BY anime_id, related_anime_id
    HAVING bool_or(relation_type = 'Prequel')
       AND bool_or(relation_type = 'Sequel')) t;
  RAISE NOTICE 'rule 5 anime_relation: undecidable pairs left = %', n;

  SELECT count(*) INTO n FROM (SELECT 1 FROM manga_relation
    GROUP BY manga_id, related_manga_id
    HAVING bool_or(relation_type = 'Prequel')
       AND bool_or(relation_type = 'Sequel')) t;
  RAISE NOTICE 'rule 5 manga_relation: contradictory pairs before = %', n;
  DELETE FROM manga_relation r USING manga a, manga b
  WHERE a.mal_id = r.manga_id AND b.mal_id = r.related_manga_id
    AND a.published_from IS NOT NULL AND b.published_from IS NOT NULL
    AND a.published_from <> b.published_from
    AND r.manga_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_manga_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM manga_relation p
      WHERE p.manga_id = r.manga_id AND p.related_manga_id = r.related_manga_id
        AND p.relation_type = 'Prequel')
    AND EXISTS (SELECT 1 FROM manga_relation q
      WHERE q.manga_id = r.manga_id AND q.related_manga_id = r.related_manga_id
        AND q.relation_type = 'Sequel')
    AND ((r.relation_type = 'Prequel' AND b.published_from > a.published_from)
      OR (r.relation_type = 'Sequel' AND b.published_from < a.published_from));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'rule 5 manga_relation: inconsistent rows deleted = %', n;
  SELECT count(*) INTO n FROM (SELECT 1 FROM manga_relation
    GROUP BY manga_id, related_manga_id
    HAVING bool_or(relation_type = 'Prequel')
       AND bool_or(relation_type = 'Sequel')) t;
  RAISE NOTICE 'rule 5 manga_relation: undecidable pairs left = %', n;
END $$;

COMMIT;
