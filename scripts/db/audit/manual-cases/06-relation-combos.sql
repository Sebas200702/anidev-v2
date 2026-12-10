-- Manual cases 6/7: anime/manga pairs with several relation types
-- (anime_relation_conflicting_types, manga_relation_conflicting_types).
-- One row per (media, combination of types): pair count, class, 3 sample
-- pairs "from>to" and, for the first sample, the types stored in the
-- reverse direction. Class:
--   redundant_other     : contains 'Other' next to a specific type; the
--                         specific type carries the information
--   contradictory       : Prequel together with Sequel on the same
--                         direction of one pair
--   plausible_multi_type: every other combination (MAL lists one related
--                         entry under several relation groups)
-- Read-only. Run: psql --csv -f 06-relation-combos.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH p AS (
  SELECT 'anime' AS media, anime_id AS a, related_anime_id AS b,
    string_agg(DISTINCT relation_type, ' + ' ORDER BY relation_type) AS combo,
    array_agg(DISTINCT relation_type) AS types
  FROM anime_relation GROUP BY 2, 3 HAVING count(DISTINCT lower(relation_type)) > 1
  UNION ALL
  SELECT 'manga', manga_id, related_manga_id,
    string_agg(DISTINCT relation_type, ' + ' ORDER BY relation_type),
    array_agg(DISTINCT relation_type)
  FROM manga_relation GROUP BY 2, 3 HAVING count(DISTINCT lower(relation_type)) > 1
), c AS (
  SELECT *, CASE WHEN 'Other' = ANY (types) THEN 'redundant_other'
                 WHEN 'Prequel' = ANY (types) AND 'Sequel' = ANY (types) THEN 'contradictory'
                 ELSE 'plausible_multi_type' END AS class
  FROM p
)
SELECT media, combo, class, count(*) AS pairs,
  string_agg(a || '>' || b, ' ' ORDER BY a, b) FILTER (WHERE rn <= 3) AS sample_pairs,
  (array_agg(
    CASE media WHEN 'anime' THEN (SELECT string_agg(DISTINCT r.relation_type, ' + ') FROM anime_relation r
                                   WHERE r.anime_id = b AND r.related_anime_id = a)
               ELSE (SELECT string_agg(DISTINCT r.relation_type, ' + ') FROM manga_relation r
                      WHERE r.manga_id = b AND r.related_manga_id = a) END ORDER BY a, b))[1] AS first_sample_reverse_types
FROM (SELECT c.*, row_number() OVER (PARTITION BY media, combo ORDER BY a, b) AS rn FROM c) c
GROUP BY media, combo, class
ORDER BY media, pairs DESC, combo;

ROLLBACK;
