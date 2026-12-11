-- Manual cases 5/7: external ids shared by several anime in
-- anime_external_ids (anilist_id, tvdb_id, ann_id), reported only by the
-- audit. One row per (id kind, id, anime). Class:
--   different_entries  : the rows differ in type, year or episode count
--                        (a season/part/movie mapped to one series id, or a
--                        wrong id) -> external id is shared, rows are distinct
--   possible_duplicate : same type, year and episode count -> candidate
--                        duplicate anime rows
-- Read-only. Run: psql --csv -f 05-external-ids.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH x AS (
  SELECT 'anilist_id' AS kind, anilist_id AS ext_id, anime_id FROM anime_external_ids WHERE anilist_id IS NOT NULL
  UNION ALL SELECT 'tvdb_id', tvdb_id, anime_id FROM anime_external_ids WHERE tvdb_id IS NOT NULL
  UNION ALL SELECT 'ann_id', ann_id, anime_id FROM anime_external_ids WHERE ann_id IS NOT NULL
), g AS (
  SELECT kind, ext_id FROM x GROUP BY 1, 2 HAVING count(*) > 1
)
SELECT x.kind, x.ext_id, count(*) OVER w AS group_size, a.mal_id AS anime_id, a.title,
  a.type, a.year, a.episodes, a.aired_from::date AS aired_from,
  CASE WHEN d.n_shapes = 1 THEN 'possible_duplicate'
       ELSE 'different_entries' END AS class,
  (a.mal_id >= 1000000000) AS synthetic_id
FROM x JOIN g USING (kind, ext_id) JOIN anime a ON a.mal_id = x.anime_id
JOIN (SELECT x2.kind, x2.ext_id, count(DISTINCT (a2.type, a2.year, a2.episodes)) AS n_shapes
      FROM x x2 JOIN anime a2 ON a2.mal_id = x2.anime_id GROUP BY 1, 2) d
  ON d.kind = x.kind AND d.ext_id = x.ext_id
WINDOW w AS (PARTITION BY x.kind, x.ext_id)
ORDER BY x.kind, x.ext_id, a.mal_id;

ROLLBACK;
