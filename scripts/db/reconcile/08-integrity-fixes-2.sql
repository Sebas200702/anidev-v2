-- 08-integrity-fixes-2.sql — deterministic integrity fixes, second pass (spec
-- S9, odd/tasks/kitsu-mapping-repair.md).
--   (a) generic fake episode titles (Complete Movie, Untitled, TBA, OVA, OAD,
--       "#NN", "Act N", empty/blank) -> the placeholder shape used by the
--       scraper: 'Episode ' || lpad(number, 2, '0').
--   (b) (runs after (d)) undated episodes with a placeholder/empty title numbered above
--       anime.episodes (> 0) on NON-finished anime are deleted (Kitsu empty
--       slots). Rows referenced by watch_progress, episode_source or
--       episode_subtitle are SKIPPED and reported.
--   (c) anime.aired_to < aired_from: a Jan 1 (UTC) end date is the year-only
--       artefact -> aired_to = aired_from; any other inversion -> NULL.
--   (d) episode.aired outside the anime range by more than 31 days ->
--       aired = NULL. Run it after the ani.zip date refresh (scraper), which
--       is what puts real dates in; before it, correct dates are not yet
--       there to compare. Guards (the range cannot be trusted there): a Jan 1
--       end date counts as the end of that year; a multi-episode anime whose
--       aired_to = aired_from has no upper bound; NULL bounds are skipped.
--   (e) the missing inverse relation is inserted for Sequel<->Prequel and
--       Parent Story<->Side Story when the target holds NO relation at all to
--       the source.
--   (f) AniList's generic "Narrator" id 36309, shared by several characters,
--       is cleared from character.anilist_id and character_external.
--   (g) anime with the Hentai genre and a rating other than 'Rx - Hentai'
--       (NULL included) -> 'Rx - Hentai'.
--   (h) producer Hobby Japan 928 merges into 547; the 5 Nintama Rantarou
--       (anime 1199) duplicate songs merge into their twin. Same
--       copy-then-delete mechanics as 02/04/05 (children cascade).
--   Report only: the real MAL character duplicate pairs (same AniList id other
--   than 36309 and same name token-set) are NOT merged (manual decision).
-- One transaction, idempotent (a second run changes 0 rows), per-step counts
-- as NOTICEs. Fixture rows (ids 999000000..999999999) are never touched.
-- Run after 01..07 and after the episode refill. AFTER 08 re-run 01..05: the
-- scraper re-writes taxonomy links (taxonomy drift). Run with ON_ERROR_STOP,
-- capture stderr.
\set ON_ERROR_STOP on
BEGIN;

-- ===================================== (a) generic fake episode titles
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM episode e
  WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999
    AND (trim(e.title) = ''
      OR lower(trim(e.title)) ~ '^(complete movie|untitled|tba|ova|oad)$'
      OR trim(e.title) ~ '^#\s*\d+$'
      OR lower(trim(e.title)) ~ '^act\s*\d+$');
  RAISE NOTICE '(a) generic/empty episode titles (-> Episode NN) = %', n;
  SELECT count(*) INTO n FROM episode e
  WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999
    AND trim(e.title) = '';
  RAISE NOTICE '(a) ... of which empty/blank = %', n;
END $$;

UPDATE episode e
SET title = 'Episode ' || lpad(e.number::text, 2, '0')
WHERE e.anime_id NOT BETWEEN 999000000 AND 999999999
  AND (trim(e.title) = ''
    OR lower(trim(e.title)) ~ '^(complete movie|untitled|tba|ova|oad)$'
    OR trim(e.title) ~ '^#\s*\d+$'
    OR lower(trim(e.title)) ~ '^act\s*\d+$');

-- ============================================ (c) aired_to < aired_from
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM anime
  WHERE aired_to < aired_from
    AND aired_to = date_trunc('year', aired_to AT TIME ZONE 'UTC')
                   AT TIME ZONE 'UTC'
    AND mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE '(c) aired_to on Jan 1 and < aired_from (-> aired_from) = %', n;
  SELECT count(*) INTO n FROM anime
  WHERE aired_to < aired_from
    AND aired_to <> date_trunc('year', aired_to AT TIME ZONE 'UTC')
                    AT TIME ZONE 'UTC'
    AND mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE '(c) other aired_to < aired_from (-> NULL) = %', n;
END $$;

UPDATE anime SET aired_to = aired_from
WHERE aired_to < aired_from
  AND aired_to = date_trunc('year', aired_to AT TIME ZONE 'UTC')
                 AT TIME ZONE 'UTC'
  AND mal_id NOT BETWEEN 999000000 AND 999999999;

UPDATE anime SET aired_to = NULL
WHERE aired_to < aired_from
  AND mal_id NOT BETWEEN 999000000 AND 999999999;

-- ============================== (d) episode dates outside the anime range
-- aired is ISO text (YYYY-MM-DD), so the bounds compare as text; only rows
-- matching the shape are considered.
CREATE TEMP TABLE _out ON COMMIT DROP AS
SELECT e.id, e.anime_id
FROM episode e
JOIN anime a ON a.mal_id = e.anime_id
WHERE e.aired ~ '^\d{4}-\d{2}-\d{2}$'
  AND a.mal_id NOT BETWEEN 999000000 AND 999999999
  AND (
    (a.aired_from IS NOT NULL
      AND e.aired < to_char(
        (a.aired_from AT TIME ZONE 'UTC')::date - 31, 'YYYY-MM-DD'))
    OR (a.aired_to IS NOT NULL
      AND NOT (a.aired_to = a.aired_from AND coalesce(a.episodes, 0) > 1)
      AND e.aired > to_char(
        (a.aired_to AT TIME ZONE 'UTC')::date + 31
        + CASE WHEN a.aired_to = date_trunc('year', a.aired_to AT TIME ZONE 'UTC')
                                 AT TIME ZONE 'UTC'
               THEN 365 ELSE 0 END, 'YYYY-MM-DD')));
CREATE INDEX ON _out (id);
ANALYZE _out;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _out;
  RAISE NOTICE '(d) episodes aired outside the anime range by > 31 days (-> NULL) = %', n;
  SELECT count(DISTINCT anime_id) INTO n FROM _out;
  RAISE NOTICE '(d) ... anime affected = %', n;
END $$;

UPDATE episode SET aired = NULL WHERE id IN (SELECT id FROM _out);

-- ============================== (b) undated placeholder slots past the end
-- Runs after (d) on purpose: (d) can turn a dated slot into an undated one, and
-- running (b) first would leave those for a second run (not idempotent).
CREATE TEMP TABLE _slots ON COMMIT DROP AS
SELECT e.id, e.anime_id,
       EXISTS (SELECT 1 FROM watch_progress w WHERE w.episode_id = e.id)
         AS has_progress,
       EXISTS (SELECT 1 FROM episode_source s WHERE s.episode_id = e.id)
         AS has_source,
       EXISTS (SELECT 1 FROM episode_subtitle t WHERE t.episode_id = e.id)
         AS has_subtitle
FROM episode e
JOIN anime a ON a.mal_id = e.anime_id
WHERE a.status IS DISTINCT FROM 'Finished Airing'
  AND a.episodes > 0
  AND e.number > a.episodes
  AND (e.aired IS NULL OR trim(e.aired) = '')
  AND (trim(e.title) = '' OR e.title ~ '^Episode \d+$')
  AND a.mal_id NOT BETWEEN 999000000 AND 999999999;
CREATE INDEX ON _slots (id);
ANALYZE _slots;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _slots;
  RAISE NOTICE '(b) undated placeholder slots above anime.episodes (non-finished) = %', n;
  SELECT count(DISTINCT anime_id) INTO n FROM _slots;
  RAISE NOTICE '(b) ... anime affected = %', n;
  SELECT count(*) INTO n FROM _slots
  WHERE has_progress OR has_source OR has_subtitle;
  RAISE NOTICE '(b) SKIPPED (referenced) = %', n;
  SELECT count(*) INTO n FROM _slots
  WHERE NOT (has_progress OR has_source OR has_subtitle);
  RAISE NOTICE '(b) episode rows to delete = %', n;
  SELECT count(*) INTO n FROM episode_media m
  WHERE m.episode_id IN (SELECT id FROM _slots
    WHERE NOT (has_progress OR has_source OR has_subtitle));
  RAISE NOTICE '(b) ... cascading episode_media = %', n;
END $$;

DELETE FROM episode
WHERE id IN (SELECT id FROM _slots
  WHERE NOT (has_progress OR has_source OR has_subtitle));

-- ========================================== (e) missing inverse relations
DO $$
DECLARE n bigint;
BEGIN
  INSERT INTO anime_relation (anime_id, relation_type, related_anime_id)
  SELECT DISTINCT r.related_anime_id,
    CASE r.relation_type WHEN 'Sequel' THEN 'Prequel'
      WHEN 'Prequel' THEN 'Sequel'
      WHEN 'Parent Story' THEN 'Side Story'
      WHEN 'Side Story' THEN 'Parent Story' END,
    r.anime_id
  FROM anime_relation r
  WHERE r.relation_type IN ('Sequel', 'Prequel', 'Parent Story', 'Side Story')
    AND r.anime_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_anime_id NOT BETWEEN 999000000 AND 999999999
    AND NOT EXISTS (SELECT 1 FROM anime_relation x
      WHERE x.anime_id = r.related_anime_id
        AND x.related_anime_id = r.anime_id)
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(e) anime_relation: inverse rows inserted = %', n;
END $$;

-- ============================================ (f) AniList "Narrator" id
DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM character
  WHERE anilist_id = 36309 AND mal_id NOT BETWEEN 999000000 AND 999999999;
  RAISE NOTICE '(f) characters holding anilist_id 36309 = %', n;
  IF n > 1 THEN
    UPDATE character SET anilist_id = NULL
    WHERE anilist_id = 36309 AND mal_id NOT BETWEEN 999000000 AND 999999999;
    GET DIAGNOSTICS n = ROW_COUNT;
    RAISE NOTICE '(f) character.anilist_id cleared = %', n;
  END IF;
  -- External AniList row: only the id is dropped, the row stays.
  UPDATE character_external SET anilist_id = NULL
  WHERE anilist_id = 36309
    AND character_id NOT BETWEEN 999000000 AND 999999999
    AND (SELECT count(*) FROM character_external x
         WHERE x.anilist_id = 36309) > 1;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(f) character_external.anilist_id cleared = %', n;
END $$;

-- ============================================ (g) Hentai genre -> Rx rating
DO $$
DECLARE n bigint;
BEGIN
  UPDATE anime a SET rating = 'Rx - Hentai'
  WHERE a.rating IS DISTINCT FROM 'Rx - Hentai'
    AND a.mal_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM anime_genre ag
      JOIN genre g ON g.mal_id = ag.genre_id
      WHERE ag.anime_id = a.mal_id AND g.name = 'Hentai');
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(g) anime with Hentai genre set to Rx - Hentai = %', n;
END $$;

-- ====================================== (h) producer Hobby Japan 928 -> 547
-- Guarded by ids and the shared Default title. Survivor 547 (41 anime, the
-- established date); the empty twin 928 goes. Its children are copied first
-- (the unique keys decide what is already there), NULL columns are filled.
CREATE TEMP TABLE _pmap (loser int PRIMARY KEY, survivor int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _pmap
SELECT 928, 547
WHERE EXISTS (SELECT 1 FROM producer WHERE mal_id = 928)
  AND EXISTS (SELECT 1 FROM producer WHERE mal_id = 547)
  AND EXISTS (SELECT 1 FROM producer_title WHERE producer_id = 928
    AND type = 'Default' AND lower(trim(title)) = 'hobby japan')
  AND EXISTS (SELECT 1 FROM producer_title WHERE producer_id = 547
    AND type = 'Default' AND lower(trim(title)) = 'hobby japan');

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _pmap;
  RAISE NOTICE '(h) producers to merge (Hobby Japan 928 -> 547) = %', n;

  UPDATE producer r SET
    established = coalesce(nullif(trim(r.established), ''), f.established),
    about = coalesce(nullif(trim(r.about), ''), f.about),
    count = coalesce(r.count, f.count)
  FROM (SELECT m.survivor,
      (array_agg(s.established ORDER BY s.mal_id)
        FILTER (WHERE trim(s.established) <> ''))[1] AS established,
      (array_agg(s.about ORDER BY s.mal_id)
        FILTER (WHERE trim(s.about) <> ''))[1] AS about,
      (array_agg(s.count ORDER BY s.mal_id)
        FILTER (WHERE s.count IS NOT NULL))[1] AS count
    FROM _pmap m JOIN producer s ON s.mal_id = m.loser
    GROUP BY m.survivor) f
  WHERE r.mal_id = f.survivor AND (
    (nullif(trim(r.established), '') IS NULL AND f.established IS NOT NULL)
    OR (nullif(trim(r.about), '') IS NULL AND f.about IS NOT NULL)
    OR (r.count IS NULL AND f.count IS NOT NULL));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) producer: survivors with filled columns = %', n;

  INSERT INTO producer_title (producer_id, type, title)
  SELECT m.survivor, t.type, t.title
  FROM producer_title t JOIN _pmap m ON m.loser = t.producer_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) producer_title: rows copied = %', n;

  INSERT INTO anime_producer (anime_id, producer_id, role)
  SELECT t.anime_id, m.survivor, t.role
  FROM anime_producer t JOIN _pmap m ON m.loser = t.producer_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) anime_producer: rows copied = %', n;

  INSERT INTO manga_producer (manga_id, producer_id, role)
  SELECT t.manga_id, m.survivor, t.role
  FROM manga_producer t JOIN _pmap m ON m.loser = t.producer_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) manga_producer: rows copied = %', n;

  INSERT INTO producer_media (producer_id, media_type, src, size, source, priority)
  SELECT m.survivor, t.media_type, t.src, t.size, t.source, t.priority
  FROM producer_media t JOIN _pmap m ON m.loser = t.producer_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) producer_media: rows copied = %', n;

  DELETE FROM producer p USING _pmap m WHERE p.mal_id = m.loser;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) producer: duplicates merged and deleted = %', n;
END $$;

-- ================= (h) Nintama Rantarou (anime 1199): 5 duplicate songs
-- Two AniList-synthetic copies of the same ending, same anime and type and
-- the same non-NULL episode range once normalised ("eps 200-265" =
-- "200-265"). 04 cannot merge them: the artists are romanisation variants
-- ("Junichi&JJr" / "Junich and JJr"). The survivor is the 1000076xxx row
-- (its sequence numbering is the consistent one). Listed by id and guarded
-- by anime, type and episodes. 1000076897 / 1300346536 (the "Second
-- Generation" version) is deliberately left alone.
CREATE TEMP TABLE _mmap (loser int PRIMARY KEY, survivor int NOT NULL)
  ON COMMIT DROP;
INSERT INTO _mmap
SELECT p.loser, p.survivor
FROM (VALUES (1300346516, 1000076898), (1300346528, 1000076899),
             (1300346529, 1000076900), (1300346534, 1000076906),
             (1300346535, 1000076907)) AS p (loser, survivor)
JOIN music l ON l.id = p.loser
JOIN music s ON s.id = p.survivor
JOIN anime_music al ON al.music_id = l.id AND al.anime_id = 1199
JOIN anime_music asv ON asv.music_id = s.id AND asv.anime_id = 1199
WHERE l.type = 'ED' AND s.type = 'ED'
  AND nullif(regexp_replace(lower(coalesce(al.episodes, '')),
        '\m(episodes?|eps?)\M\.?|\s', '', 'g'), '')
    = nullif(regexp_replace(lower(coalesce(asv.episodes, '')),
        '\m(episodes?|eps?)\M\.?|\s', '', 'g'), '');
ANALYZE _mmap;

DO $$
DECLARE n bigint;
BEGIN
  SELECT count(*) INTO n FROM _mmap;
  RAISE NOTICE '(h) music: Nintama duplicate songs to merge = %', n;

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
  RAISE NOTICE '(h) music: survivors with filled columns = %', n;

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
  RAISE NOTICE '(h) anime_music: survivor links filled = %', n;

  INSERT INTO anime_music (anime_id, music_id, sequence, episodes)
  SELECT s.anime_id, m.survivor, s.sequence, s.episodes
  FROM anime_music s JOIN _mmap m ON m.loser = s.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) anime_music: links repointed = %', n;

  INSERT INTO music_artist (music_id, artist_id)
  SELECT m.survivor, a.artist_id FROM music_artist a
  JOIN _mmap m ON m.loser = a.music_id ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) music_artist: rows copied (union of artists) = %', n;

  INSERT INTO music_stream (music_id, provider, url, external_id, country)
  SELECT m.survivor, t.provider, t.url, t.external_id, t.country
  FROM music_stream t JOIN _mmap m ON m.loser = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) music_stream: rows copied = %', n;

  INSERT INTO music_media (music_id, media_type, src, size, source, priority)
  SELECT m.survivor, t.media_type, t.src, t.size, t.source, t.priority
  FROM music_media t JOIN _mmap m ON m.loser = t.music_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) music_media: rows copied = %', n;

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
  RAISE NOTICE '(h) music_version: rows moved = %', n;

  DELETE FROM music s USING _mmap m WHERE s.id = m.loser;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE '(h) music: duplicate songs merged and deleted = %', n;
END $$;

-- ================================= report: real MAL character duplicates
-- Same anilist_id (other than the generic 36309) and the same name
-- token-set (lowercase, commas/dots dropped, tokens sorted). Never merged:
-- see scripts/db/audit/manual-cases/08-mal-character-pairs.sql.
DO $$
DECLARE n bigint;
BEGIN
  WITH real AS (
    SELECT c.mal_id, c.anilist_id,
      (SELECT string_agg(t, ' ' ORDER BY t)
         FROM unnest(string_to_array(
           lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t
        WHERE t <> '') AS ntok
    FROM character c
    WHERE c.anilist_id IS NOT NULL AND c.anilist_id <> 36309
      AND c.mal_id < 1000000000
      AND c.mal_id NOT BETWEEN 999000000 AND 999999999)
  SELECT count(*) INTO n
  FROM real a JOIN real b
    ON b.anilist_id = a.anilist_id AND b.ntok = a.ntok AND b.mal_id > a.mal_id;
  RAISE NOTICE 'REPORT real MAL character duplicate pairs (not merged) = %', n;
END $$;

COMMIT;
