-- 01-vocabulary.sql — canonical vocabularies (spec S5).
--   character roles   : Main | Supporting | Background
--   relation types    : MAL title style (Sequel, Side Story, Spin-off, ...)
--   manga.status      : lowercase majority values
--   music.type        : OP | ED
-- One transaction, idempotent (a second run changes 0 rows), per-step counts
-- are printed as NOTICEs. E2E fixture rows (ids 999000000..999999999) are
-- never touched (S9). Run with ON_ERROR_STOP and capture stderr (NOTICEs).
\set ON_ERROR_STOP on
BEGIN;

-- Roles: map every spelling to its canonical value and rank (Main wins).
CREATE TEMP TABLE _role_map (raw text PRIMARY KEY, canon text, rnk int)
  ON COMMIT DROP;
INSERT INTO _role_map VALUES
  ('Main','Main',1),('MAIN','Main',1),('main','Main',1),
  ('Supporting','Supporting',2),('SUPPORTING','Supporting',2),
  ('supporting','Supporting',2),
  ('Background','Background',3),('BACKGROUND','Background',3),
  ('background','Background',3);

-- Relations: key = lower(type) with '_' and '-' normalised to a space.
-- Types not listed here (e.g. AniList SOURCE/COMPILATION/CONTAINS) are
-- left untouched and reported, never guessed.
CREATE TEMP TABLE _rel_map (key text PRIMARY KEY, canon text) ON COMMIT DROP;
INSERT INTO _rel_map VALUES
  ('sequel','Sequel'),('prequel','Prequel'),('side story','Side Story'),
  ('alternative setting','Alternative Setting'),
  ('alternative version','Alternative Version'),
  ('parent story','Parent Story'),('full story','Full Story'),
  ('spin off','Spin-off'),('summary','Summary'),('character','Character'),
  ('adaptation','Adaptation'),('other','Other');

-- ---------------------------------------------------------------- roles
-- Per (title, character) keep ONE row: MAL title-case first, then highest
-- role. Deleting before updating avoids PK (id, character_id, role) clashes.
DO $$
DECLARE n bigint;
BEGIN
  WITH ranked AS (
    SELECT a.ctid AS rid, row_number() OVER (
      PARTITION BY a.anime_id, a.character_id
      ORDER BY (a.role = m.canon) DESC, m.rnk, a.role) AS rn
    FROM anime_character a JOIN _role_map m ON m.raw = a.role
    WHERE a.anime_id NOT BETWEEN 999000000 AND 999999999
      AND a.character_id NOT BETWEEN 999000000 AND 999999999)
  DELETE FROM anime_character a USING ranked r
  WHERE a.ctid = r.rid AND r.rn > 1;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_character: duplicate role rows deleted = %', n;

  UPDATE anime_character a SET role = m.canon FROM _role_map m
  WHERE m.raw = a.role AND a.role <> m.canon
    AND a.anime_id NOT BETWEEN 999000000 AND 999999999
    AND a.character_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_character: roles normalised = %', n;

  WITH ranked AS (
    SELECT a.ctid AS rid, row_number() OVER (
      PARTITION BY a.manga_id, a.character_id
      ORDER BY (a.role = m.canon) DESC, m.rnk, a.role) AS rn
    FROM manga_character a JOIN _role_map m ON m.raw = a.role
    WHERE a.manga_id NOT BETWEEN 999000000 AND 999999999
      AND a.character_id NOT BETWEEN 999000000 AND 999999999)
  DELETE FROM manga_character a USING ranked r
  WHERE a.ctid = r.rid AND r.rn > 1;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_character: duplicate role rows deleted = %', n;

  UPDATE manga_character a SET role = m.canon FROM _role_map m
  WHERE m.raw = a.role AND a.role <> m.canon
    AND a.manga_id NOT BETWEEN 999000000 AND 999999999
    AND a.character_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_character: roles normalised = %', n;

  SELECT count(*) INTO n FROM (
    SELECT role FROM anime_character UNION ALL SELECT role FROM manga_character
  ) x WHERE role NOT IN ('Main','Supporting','Background');
  IF n > 0 THEN
    RAISE NOTICE 'WARNING: % character rows keep a non-canonical role', n;
  END IF;
END $$;

-- ------------------------------------------------------------ relations
-- Order per table: (1) drop self-relations; (2) when a pair has a title-case
-- (MAL-origin) row, drop the other-cased rows of that pair; (3) collapse
-- rows that normalise to the same canonical type; (4) rewrite the type.
DO $$
DECLARE n bigint;
BEGIN
  DELETE FROM anime_relation
  WHERE anime_id = related_anime_id
    AND anime_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_relation: self-relations deleted = %', n;

  DELETE FROM anime_relation r USING _rel_map m
  WHERE m.key = lower(regexp_replace(r.relation_type, '[_ -]+', ' ', 'g'))
    AND r.relation_type !~ '^[A-Z][a-z]'
    AND r.anime_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_anime_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM anime_relation t
      WHERE t.anime_id = r.anime_id
        AND t.related_anime_id = r.related_anime_id
        AND t.relation_type ~ '^[A-Z][a-z]');
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_relation: other-cased rows deleted (title-case wins) = %', n;

  WITH ranked AS (
    SELECT r.ctid AS rid, row_number() OVER (
      PARTITION BY r.anime_id, r.related_anime_id, m.canon
      ORDER BY (r.relation_type = m.canon) DESC, r.relation_type) AS rn
    FROM anime_relation r JOIN _rel_map m
      ON m.key = lower(regexp_replace(r.relation_type, '[_ -]+', ' ', 'g'))
    WHERE r.anime_id NOT BETWEEN 999000000 AND 999999999
      AND r.related_anime_id NOT BETWEEN 999000000 AND 999999999)
  DELETE FROM anime_relation r USING ranked k
  WHERE r.ctid = k.rid AND k.rn > 1;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_relation: same-canonical duplicates deleted = %', n;

  UPDATE anime_relation r SET relation_type = m.canon FROM _rel_map m
  WHERE m.key = lower(regexp_replace(r.relation_type, '[_ -]+', ' ', 'g'))
    AND r.relation_type <> m.canon
    AND r.anime_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_anime_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'anime_relation: types normalised = %', n;

  DELETE FROM manga_relation
  WHERE manga_id = related_manga_id
    AND manga_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_relation: self-relations deleted = %', n;

  DELETE FROM manga_relation r USING _rel_map m
  WHERE m.key = lower(regexp_replace(r.relation_type, '[_ -]+', ' ', 'g'))
    AND r.relation_type !~ '^[A-Z][a-z]'
    AND r.manga_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_manga_id NOT BETWEEN 999000000 AND 999999999
    AND EXISTS (SELECT 1 FROM manga_relation t
      WHERE t.manga_id = r.manga_id
        AND t.related_manga_id = r.related_manga_id
        AND t.relation_type ~ '^[A-Z][a-z]');
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_relation: other-cased rows deleted (title-case wins) = %', n;

  WITH ranked AS (
    SELECT r.ctid AS rid, row_number() OVER (
      PARTITION BY r.manga_id, r.related_manga_id, m.canon
      ORDER BY (r.relation_type = m.canon) DESC, r.relation_type) AS rn
    FROM manga_relation r JOIN _rel_map m
      ON m.key = lower(regexp_replace(r.relation_type, '[_ -]+', ' ', 'g'))
    WHERE r.manga_id NOT BETWEEN 999000000 AND 999999999
      AND r.related_manga_id NOT BETWEEN 999000000 AND 999999999)
  DELETE FROM manga_relation r USING ranked k
  WHERE r.ctid = k.rid AND k.rn > 1;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_relation: same-canonical duplicates deleted = %', n;

  UPDATE manga_relation r SET relation_type = m.canon FROM _rel_map m
  WHERE m.key = lower(regexp_replace(r.relation_type, '[_ -]+', ' ', 'g'))
    AND r.relation_type <> m.canon
    AND r.manga_id NOT BETWEEN 999000000 AND 999999999
    AND r.related_manga_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga_relation: types normalised = %', n;

END $$;

SELECT 'unmapped relation type' AS notice, 'anime' AS kind, relation_type, count(*)
FROM anime_relation r
WHERE NOT EXISTS (SELECT 1 FROM _rel_map m WHERE m.canon = r.relation_type)
GROUP BY relation_type
UNION ALL
SELECT 'unmapped relation type', 'manga', relation_type, count(*)
FROM manga_relation r
WHERE NOT EXISTS (SELECT 1 FROM _rel_map m WHERE m.canon = r.relation_type)
GROUP BY relation_type;

-- ---------------------------------------------------------- manga status
DO $$
DECLARE n bigint;
BEGIN
  UPDATE manga SET status = CASE
      WHEN status IN ('FINISHED','Finished') THEN 'finished'
      WHEN status = 'RELEASING' THEN 'currently_publishing'
      WHEN status = 'CANCELLED' THEN 'discontinued'
      WHEN length(status) = 0 THEN NULL END
  WHERE status IN ('FINISHED','Finished','RELEASING','CANCELLED','')
    AND mal_id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'manga.status: rows normalised = %', n;

-- ------------------------------------------------------------ music type
  UPDATE music SET type = CASE lower(type)
      WHEN 'opening' THEN 'OP' WHEN 'ending' THEN 'ED' END
  WHERE lower(type) IN ('opening','ending')
    AND id NOT BETWEEN 999000000 AND 999999999;
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'music.type: rows normalised = %', n;
END $$;

COMMIT;
