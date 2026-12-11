-- Read-only summary of the residual findings the reconcile scripts did not
-- auto-fix (spec S10, task T9). One row per (category, subclass) with the
-- number of cases and rows. The per-case evidence lives in manual-cases/*.sql
-- (one CSV each, see README.md; 8 = real MAL character pairs); the classes below are the same ones.
-- Totals match the audit findings after 01..04 ran. SELECT-only inside a
-- READ ONLY transaction that is rolled back; local or production.
--
-- Run: psql --csv -f scripts/db/audit/manual-cases.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH chars AS (  -- 1: synthetic characters with several real twins
  SELECT s.mal_id AS sid,
    count(*) AS n, count(*) FILTER (WHERE m.name_tok = s.name_tok) AS same_name
  FROM (SELECT c.*, (SELECT string_agg(t, ' ' ORDER BY t) FROM unnest(
          string_to_array(lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t
          WHERE t <> '') AS name_tok FROM character c WHERE anilist_id IS NOT NULL) s
  JOIN (SELECT c.*, (SELECT string_agg(t, ' ' ORDER BY t) FROM unnest(
          string_to_array(lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t
          WHERE t <> '') AS name_tok FROM character c WHERE anilist_id IS NOT NULL) m
    ON m.anilist_id = s.anilist_id AND m.mal_id < 1000000000
  WHERE s.mal_id >= 1000000000 GROUP BY s.mal_id HAVING count(*) > 1
), songs AS (  -- 3: repeated real songs under one anime + title + type
  SELECT am.anime_id, lower(trim(m.title)) AS k, m.type, m.id, am.sequence,
    nullif(regexp_replace(lower(coalesce(am.episodes, '')),
      '\m(episodes?|eps?)\M\.?|\s', '', 'g'), '') AS en,
    coalesce((SELECT array_agg(artist_id ORDER BY artist_id) FROM music_artist
      WHERE music_id = m.id), '{}'::int[]) AS arts
  FROM anime_music am JOIN music m ON m.id = am.music_id
), sg AS (
  SELECT s.* FROM songs s JOIN (SELECT anime_id, k, type FROM songs GROUP BY 1, 2, 3
    HAVING count(DISTINCT id) > 1) x USING (anime_id, k, type)
), tw AS (
  SELECT DISTINCT a.id FROM sg a JOIN sg b ON b.anime_id = a.anime_id AND b.k = a.k
    AND b.type = a.type AND b.id <> a.id AND a.sequence = b.sequence
    AND a.arts = b.arts AND a.en IS NOT DISTINCT FROM b.en
), sc AS (
  SELECT anime_id, k, type, count(*) AS n,
    count(*) FILTER (WHERE sequence IS NOT NULL) AS anchors,
    count(DISTINCT sequence) AS dseq, bool_or(id IN (SELECT id FROM tw)) AS twins
  FROM sg GROUP BY 1, 2, 3
), rels AS (  -- 6: pairs with several relation types
  SELECT 'anime' AS media, array_agg(DISTINCT relation_type) AS types FROM anime_relation
    GROUP BY anime_id, related_anime_id HAVING count(DISTINCT lower(relation_type)) > 1
  UNION ALL
  SELECT 'manga', array_agg(DISTINCT relation_type) FROM manga_relation
    GROUP BY manga_id, related_manga_id HAVING count(DISTINCT lower(relation_type)) > 1
), ext AS (  -- 5: external ids shared by several anime
  SELECT kind, ext_id, count(*) AS n,
    count(DISTINCT (a.type, a.year, a.episodes)) AS shapes
  FROM (SELECT 'anilist_id' AS kind, anilist_id AS ext_id, anime_id FROM anime_external_ids
        UNION ALL SELECT 'tvdb_id', tvdb_id, anime_id FROM anime_external_ids
        UNION ALL SELECT 'ann_id', ann_id, anime_id FROM anime_external_ids) x
  JOIN anime a ON a.mal_id = x.anime_id WHERE ext_id IS NOT NULL
  GROUP BY kind, ext_id HAVING count(*) > 1
), amb AS (  -- 2: synthetic songs with several eligible real twins (rules of 02-entities.sql)
  WITH cand AS (
    SELECT s.music_id AS sid, r.music_id AS rid,
      coalesce(s.sequence = r.sequence, false) AS same_seq,
      similarity(lower(trim(ms.title)), lower(trim(mr.title))) AS sim
    FROM anime_music s JOIN music ms ON ms.id = s.music_id AND ms.id >= 1000000000
    JOIN anime_music r ON r.anime_id = s.anime_id
    JOIN music mr ON mr.id = r.music_id AND mr.type = ms.type
      AND mr.id < 1000000000 AND mr.id NOT BETWEEN 999000000 AND 999999999
  ), elig AS (
    SELECT DISTINCT sid, rid FROM cand WHERE same_seq AND sim >= 0.5
    UNION
    SELECT DISTINCT c.sid, c.rid FROM cand c WHERE c.sim >= 0.85
      AND (SELECT count(DISTINCT x.rid) FROM cand x WHERE x.sid = c.sid AND x.sim >= 0.85) = 1
      AND (SELECT count(DISTINCT x.sid) FROM cand x WHERE x.rid = c.rid AND x.sim >= 0.85) = 1)
  SELECT sid, count(*) AS n FROM elig GROUP BY sid HAVING count(*) > 1
), mchar AS (  -- 8: real-real character pairs (same anilist_id + same name tokens)
  SELECT a.mal_id AS ia, b.mal_id AS ib FROM
   (SELECT c.mal_id, c.anilist_id, (SELECT string_agg(t, ' ' ORDER BY t) FROM unnest(
      string_to_array(lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t WHERE t <> '') AS ntok
    FROM character c WHERE anilist_id IS NOT NULL AND mal_id < 1000000000
      AND mal_id NOT BETWEEN 999000000 AND 999999999) a
  JOIN (SELECT c.mal_id, c.anilist_id, (SELECT string_agg(t, ' ' ORDER BY t) FROM unnest(
      string_to_array(lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t WHERE t <> '') AS ntok
    FROM character c WHERE anilist_id IS NOT NULL AND mal_id < 1000000000
      AND mal_id NOT BETWEEN 999000000 AND 999999999) b
    ON b.anilist_id = a.anilist_id AND b.ntok = a.ntok AND b.mal_id > a.mal_id
), coll AS (  -- 7: sequence collisions
  SELECT CASE WHEN am.sequence IS NULL AND bool_or(m.id >= 1000000000) THEN 'null_sequence_synthetic'
         WHEN am.sequence IS NULL THEN 'null_sequence_real'
         WHEN bool_and(m.id >= 1000000000) THEN 'synthetic_only'
         WHEN bool_or(m.id >= 1000000000) THEN 'synthetic_vs_real'
         WHEN count(DISTINCT lower(trim(m.title))) = 1 THEN 'real_same_title'
         ELSE 'real_different_title' END AS class, count(*) AS n
  FROM anime_music am JOIN music m ON m.id = am.music_id
  GROUP BY am.anime_id, m.type, am.sequence HAVING count(*) > 1
)
SELECT category, subclass, cases, rows FROM (
  SELECT '1_character_synthetic_with_mal_twin' AS category,
    CASE WHEN same_name = n THEN 'same_person_mal_duplicates'
         WHEN same_name = 0 THEN 'different_characters_bad_anilist_id' ELSE 'mixed' END AS subclass,
    count(*) AS cases, sum(n) AS rows FROM chars GROUP BY 2
  UNION ALL SELECT '2_synthetic_song_ambiguous', 'several_eligible_twins', count(*), sum(n) FROM amb
  UNION ALL SELECT '3_music_same_title_type_in_anime',
    CASE WHEN anchors = 0 THEN 'all_null_sequence' WHEN anchors = 1 THEN 'one_sequenced_plus_null_fragments'
         WHEN dseq < anchors AND twins THEN 'sequenced_share_seq_exact_twins'
         WHEN dseq < anchors THEN 'sequenced_share_seq_differ' ELSE 'sequenced_distinct_seq' END,
    count(*), sum(n) FROM sc GROUP BY 2
  UNION ALL SELECT '4_producer_default_title_dupes', 'groups', count(*), sum(n) FROM (
    SELECT count(DISTINCT producer_id) AS n FROM producer_title WHERE type = 'Default'
    GROUP BY lower(trim(title)) HAVING count(DISTINCT producer_id) > 1) t
  UNION ALL SELECT '5_external_id_dupes_' || kind,
    CASE WHEN shapes = 1 THEN 'possible_duplicate' ELSE 'different_entries' END, count(*), sum(n)
    FROM ext GROUP BY kind, 2
  UNION ALL SELECT '6_relation_conflicting_types_' || media,
    CASE WHEN 'Other' = ANY (types) THEN 'redundant_other'
         WHEN 'Prequel' = ANY (types) AND 'Sequel' = ANY (types) THEN 'contradictory'
         ELSE 'plausible_multi_type' END, count(*), count(*) FROM rels GROUP BY media, 2
  UNION ALL SELECT '7_anime_music_sequence_collisions', class, count(*), sum(n) FROM coll GROUP BY class
  UNION ALL SELECT '8_character_mal_pairs', 'same_anilist_id_same_name', count(*), count(*) FROM mchar
) s ORDER BY category, subclass;

ROLLBACK;
