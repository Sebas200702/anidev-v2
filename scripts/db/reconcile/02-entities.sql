-- 02-entities.sql — entity twins and duplicates (spec S6).
--   characters : AniList-synthetic rows (mal_id >= 1e9) merged into the real
--                MAL row sharing the same anilist_id
--   music      : synthetic songs merged into a real song of the same anime +
--                type only when the match is high confidence (see below)
--   artists    : same mal_id, and name-only groups with <= 1 mal_id
--   synonyms   : anime/manga title synonyms equal to the title or duplicated
--   producers  : REPORT ONLY (a Default-title group is not merged here)
-- One transaction, idempotent (a second run changes 0 rows), per-step counts
-- are printed as NOTICEs. E2E fixture rows (ids 999000000..999999999) are
-- never touched (S9). Run 01-vocabulary.sql first. Run with ON_ERROR_STOP and
-- capture stderr (NOTICEs).
-- Every child table below cascades on delete, so each merge COPIES the rows
-- the survivor lacks first and only then deletes the loser.
\set ON_ERROR_STOP on
BEGIN;

-- ======================================================== characters
-- Real twin = the only non-fixture row (mal_id < 1e9) with that anilist_id.
-- A group with several real twins is ambiguous: skipped and counted.
CREATE TEMP TABLE _char_map (sid int PRIMARY KEY, rid int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _char_map
SELECT s.mal_id, t.rid
FROM character s
JOIN (SELECT anilist_id, min(mal_id) AS rid FROM character
      WHERE mal_id < 1000000000 AND anilist_id IS NOT NULL
      GROUP BY anilist_id HAVING count(*) = 1) t
  ON t.anilist_id = s.anilist_id
WHERE s.mal_id >= 1000000000;
ANALYZE _char_map;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM character s
  WHERE s.mal_id >= 1000000000 AND s.anilist_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM _char_map m WHERE m.sid = s.mal_id)
    AND EXISTS (SELECT 1 FROM character r WHERE r.anilist_id = s.anilist_id
                AND r.mal_id < 1000000000);
  RAISE NOTICE 'character: synthetic rows SKIPPED (several real twins) = %', n;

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
  RAISE NOTICE 'character: survivors with filled columns = %', n;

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
  RAISE NOTICE 'anime_character: rows repointed = %', n;

  INSERT INTO manga_character (manga_id, character_id, role)
  SELECT DISTINCT ON (a.manga_id, m.rid) a.manga_id, m.rid, a.role
  FROM manga_character a JOIN _char_map m ON m.sid = a.character_id
  WHERE NOT EXISTS (SELECT 1 FROM manga_character x
    WHERE x.manga_id = a.manga_id AND x.character_id = m.rid)
  ORDER BY a.manga_id, m.rid,
    CASE a.role WHEN 'Main' THEN 1 WHEN 'Supporting' THEN 2 ELSE 3 END;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_character: rows repointed = %', n;

  INSERT INTO character_voice_actor (character_id, staff_id, language)
  SELECT m.rid, v.staff_id, v.language
  FROM character_voice_actor v JOIN _char_map m ON m.sid = v.character_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'character_voice_actor: rows repointed = %', n;

  INSERT INTO character_nickname (character_id, nickname)
  SELECT m.rid, c.nickname
  FROM character_nickname c JOIN _char_map m ON m.sid = c.character_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'character_nickname: rows repointed = %', n;

  INSERT INTO character_media
    (character_id, media_type, src, size, source, priority)
  SELECT m.rid, c.media_type, c.src, c.size, c.source, c.priority
  FROM character_media c JOIN _char_map m ON m.sid = c.character_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'character_media: rows repointed = %', n;

  DELETE FROM character c USING _char_map m WHERE c.mal_id = m.sid;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'character: synthetic rows merged and deleted = %', n;
END $$;

-- ============================================================== music
-- Exact (title, type) matches do not exist (L7): AniList spells titles
-- differently. Candidates: a synthetic song (id >= 1e9) and a real song
-- (id < 1e9, not a fixture) of the SAME anime and the SAME music.type.
CREATE TEMP TABLE _music_cand ON COMMIT DROP AS
SELECT s.anime_id, s.music_id AS sid, r.music_id AS rid,
  coalesce(s.sequence = r.sequence, false) AS same_seq,
  similarity(lower(trim(ms.title)), lower(trim(mr.title))) AS sim
FROM anime_music s
JOIN music ms ON ms.id = s.music_id AND ms.id >= 1000000000
JOIN anime_music r ON r.anime_id = s.anime_id
JOIN music mr ON mr.id = r.music_id AND mr.type = ms.type
  AND mr.id < 1000000000 AND mr.id NOT BETWEEN 999000000 AND 999999999;

-- Distribution of the candidate pairs (read-only report, before merging).
SELECT 'music candidate pairs' AS report,
  CASE WHEN sim >= 0.8 THEN '1: >=0.8' WHEN sim >= 0.6 THEN '2: 0.6-0.8'
       WHEN sim >= 0.4 THEN '3: 0.4-0.6' ELSE '4: <0.4' END AS similarity_band,
  same_seq, count(*) AS pairs
FROM _music_cand GROUP BY 2, 3 ORDER BY 2, 3 DESC;

-- Merge only high-confidence pairs:
--  A) same sequence and similarity >= 0.5
--  B) similarity >= 0.85 with exactly one candidate on each side
CREATE TEMP TABLE _music_elig ON COMMIT DROP AS
SELECT DISTINCT sid, rid FROM _music_cand WHERE same_seq AND sim >= 0.5
UNION
SELECT DISTINCT c.sid, c.rid FROM _music_cand c
WHERE c.sim >= 0.85
  AND (SELECT count(DISTINCT x.rid) FROM _music_cand x
       WHERE x.sid = c.sid AND x.sim >= 0.85) = 1
  AND (SELECT count(DISTINCT x.sid) FROM _music_cand x
       WHERE x.rid = c.rid AND x.sim >= 0.85) = 1;

-- One target per synthetic song; a song with several targets is ambiguous.
CREATE TEMP TABLE _music_map (sid int PRIMARY KEY, rid int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _music_map
SELECT sid, min(rid) FROM _music_elig GROUP BY sid HAVING count(*) = 1;
ANALYZE _music_map;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM (SELECT sid FROM _music_elig
    GROUP BY sid HAVING count(*) > 1) t;
  RAISE NOTICE 'music: synthetic songs SKIPPED (ambiguous targets) = %', n;
  SELECT count(*) INTO n FROM music WHERE id >= 1000000000
    AND id NOT IN (SELECT sid FROM _music_map);
  RAISE NOTICE 'music: synthetic songs kept (no high-confidence twin) = %', n;

  WITH agg AS (
    SELECT m.rid,
      (array_agg(s.title ORDER BY s.id) FILTER (WHERE trim(s.title) <> ''))[1] AS title,
      (array_agg(s.album ORDER BY s.id) FILTER (WHERE trim(s.album) <> ''))[1] AS album,
      (array_agg(s.duration ORDER BY s.id) FILTER (WHERE s.duration IS NOT NULL))[1] AS duration,
      (array_agg(s.release_date ORDER BY s.id) FILTER (WHERE s.release_date IS NOT NULL))[1] AS release_date,
      (array_agg(s.lyrics ORDER BY s.id) FILTER (WHERE trim(s.lyrics) <> ''))[1] AS lyrics,
      (array_agg(s.source ORDER BY s.id) FILTER (WHERE trim(s.source) <> ''))[1] AS source
    FROM _music_map m JOIN music s ON s.id = m.sid GROUP BY m.rid)
  UPDATE music r SET
    title = CASE WHEN trim(coalesce(r.title, '')) = '' THEN coalesce(a.title, r.title) ELSE r.title END,
    album = CASE WHEN trim(coalesce(r.album, '')) = '' THEN coalesce(a.album, r.album) ELSE r.album END,
    duration = coalesce(r.duration, a.duration),
    release_date = coalesce(r.release_date, a.release_date),
    lyrics = CASE WHEN trim(coalesce(r.lyrics, '')) = '' THEN coalesce(a.lyrics, r.lyrics) ELSE r.lyrics END,
    source = CASE WHEN trim(coalesce(r.source, '')) = '' THEN coalesce(a.source, r.source) ELSE r.source END
  FROM agg a WHERE a.rid = r.id
    AND (  (trim(coalesce(r.title, '')) = '' AND a.title IS NOT NULL)
        OR (trim(coalesce(r.album, '')) = '' AND a.album IS NOT NULL)
        OR (r.duration IS NULL AND a.duration IS NOT NULL)
        OR (r.release_date IS NULL AND a.release_date IS NOT NULL)
        OR (trim(coalesce(r.lyrics, '')) = '' AND a.lyrics IS NOT NULL)
        OR (trim(coalesce(r.source, '')) = '' AND a.source IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music: survivors with filled columns = %', n;

  -- Fill the survivor's NULL episodes where the anime is shared. The
  -- sequence is NOT filled: it feeds the same-sequence match rule, and
  -- filling it would make a second run find new pairs (not idempotent).
  UPDATE anime_music r SET episodes = s.episodes
  FROM anime_music s JOIN _music_map m ON m.sid = s.music_id
  WHERE r.music_id = m.rid AND r.anime_id = s.anime_id
    AND r.episodes IS NULL AND s.episodes IS NOT NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_music: survivor links filled = %', n;

  INSERT INTO anime_music (anime_id, music_id, sequence, episodes)
  SELECT s.anime_id, m.rid, s.sequence, s.episodes
  FROM anime_music s JOIN _music_map m ON m.sid = s.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_music: links repointed = %', n;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT m.rid, a.artist_id FROM music_artist a
  JOIN _music_map m ON m.sid = a.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_artist: rows repointed = %', n;

  INSERT INTO music_stream (music_id, provider, url, external_id, country)
  SELECT m.rid, t.provider, t.url, t.external_id, t.country
  FROM music_stream t JOIN _music_map m ON m.sid = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_stream: rows repointed = %', n;

  INSERT INTO music_media (music_id, media_type, src, size, source, priority)
  SELECT m.rid, t.media_type, t.src, t.size, t.source, t.priority
  FROM music_media t JOIN _music_map m ON m.sid = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_media: rows repointed = %', n;

  -- version_id is globally unique and music_resolution hangs off it, so the
  -- version rows move as they are. (music_resolution.song_id is a legacy
  -- external id, not music.id: left untouched.)
  UPDATE music_version v SET music_id = m.rid
  FROM _music_map m WHERE v.music_id = m.sid;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_version: rows repointed = %', n;

  -- No anime link survives on a merged song: every one was copied above.
  DELETE FROM music s USING _music_map m WHERE s.id = m.sid;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music: synthetic songs merged and deleted = %', n;
END $$;

-- ============================================================= artists
-- Survivor of a group: the row that carries the mal_id, else the lowest id.
-- Two passes, each completed (repoint + delete) before the next one reads.
CREATE TEMP TABLE _artist_map (loser int PRIMARY KEY, survivor int NOT NULL)
  ON COMMIT DROP;

DO $$
DECLARE n bigint;
BEGIN
  -- (1) same non-null mal_id.
  INSERT INTO _artist_map
  SELECT id, min(id) OVER (PARTITION BY mal_id) FROM artist
  WHERE mal_id IS NOT NULL;
  DELETE FROM _artist_map WHERE loser = survivor;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT ma.music_id, m.survivor FROM music_artist ma
  JOIN _artist_map m ON m.loser = ma.artist_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_artist: rows repointed (same mal_id) = %', n;

  DELETE FROM artist a USING _artist_map m WHERE a.id = m.loser;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'artist: same-mal_id duplicate rows deleted = %', n;

  -- (2) name-only groups (lower(trim(name))) with at most one mal_id.
  TRUNCATE _artist_map;
  INSERT INTO _artist_map
  SELECT a.id, g.survivor
  FROM artist a
  JOIN (SELECT lower(trim(name)) AS k,
          coalesce(min(id) FILTER (WHERE mal_id IS NOT NULL), min(id))
            AS survivor
        FROM artist GROUP BY 1
        HAVING count(*) > 1 AND count(DISTINCT mal_id) <= 1) g
    ON g.k = lower(trim(a.name))
  WHERE a.id <> g.survivor;

  SELECT count(*) INTO n FROM (
    SELECT 1 FROM artist GROUP BY lower(trim(name))
    HAVING count(*) > 1 AND count(DISTINCT mal_id) > 1) t;
  RAISE NOTICE 'artist: name-only groups SKIPPED (several mal_ids) = %', n;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT ma.music_id, m.survivor FROM music_artist ma
  JOIN _artist_map m ON m.loser = ma.artist_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music_artist: rows repointed (name-only) = %', n;

  DELETE FROM artist a USING _artist_map m WHERE a.id = m.loser;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'artist: name-only duplicate rows deleted = %', n;
END $$;

-- ========================================================== synonyms
DO $$
DECLARE n bigint;
BEGIN
  DELETE FROM anime_title_synonym s USING anime a
  WHERE a.mal_id = s.anime_id
    AND s.anime_id NOT BETWEEN 999000000 AND 999999999
    AND lower(trim(s.title)) IN (lower(trim(a.title)),
                                 lower(trim(a.title_english)));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_title_synonym: equal to title/title_english deleted = %', n;

  DELETE FROM anime_title_synonym s USING anime_title_synonym k
  WHERE s.anime_id = k.anime_id AND s.id > k.id
    AND s.anime_id NOT BETWEEN 999000000 AND 999999999
    AND lower(trim(s.title)) = lower(trim(k.title));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_title_synonym: per-anime duplicates deleted = %', n;

  DELETE FROM manga_title_synonym s USING manga a
  WHERE a.mal_id = s.manga_id
    AND s.manga_id NOT BETWEEN 999000000 AND 999999999
    AND lower(trim(s.title)) IN (lower(trim(a.title)),
                                 lower(trim(a.title_english)));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_title_synonym: equal to title/title_english deleted = %', n;

  DELETE FROM manga_title_synonym s USING manga_title_synonym k
  WHERE s.manga_id = k.manga_id AND s.id > k.id
    AND s.manga_id NOT BETWEEN 999000000 AND 999999999
    AND lower(trim(s.title)) = lower(trim(k.title));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_title_synonym: per-manga duplicates deleted = %', n;
END $$;

-- ========================================================= producers
-- Report only: the maintainer decides which Default-title groups merge.
WITH grp AS (
  SELECT lower(trim(title)) AS default_title,
    array_agg(DISTINCT producer_id ORDER BY producer_id) AS producer_ids
  FROM producer_title WHERE type = 'Default'
  GROUP BY 1 HAVING count(DISTINCT producer_id) > 1)
SELECT 'producer duplicate group' AS report, g.default_title, g.producer_ids,
  (SELECT array_agg(c ORDER BY p) FROM (
     SELECT p, (SELECT count(*) FROM anime_producer ap
                WHERE ap.producer_id = p) AS c
     FROM unnest(g.producer_ids) p) x) AS anime_counts,
  (SELECT array_agg(DISTINCT o.title ORDER BY o.title)
   FROM producer_title o
   WHERE o.producer_id = ANY (g.producer_ids) AND o.type <> 'Default')
    AS other_titles
FROM grp g ORDER BY g.default_title;

COMMIT;
