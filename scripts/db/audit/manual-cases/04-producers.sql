-- Manual cases 4/7: producers sharing a `Default` title (finding
-- producer_default_title_dupes, 02-entities.sql reports but never merges).
-- One row per (shared title, producer): all of its titles, anime count,
-- anime shared with the other producers of the group, and 3 sample anime.
-- Read-only. Run: psql --csv -f 04-producers.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH dup AS (
  SELECT lower(trim(title)) AS k, array_agg(DISTINCT producer_id) AS ids,
    min(title) AS shared_title
  FROM producer_title WHERE type = 'Default'
  GROUP BY 1 HAVING count(DISTINCT producer_id) > 1
), m AS (SELECT k, shared_title, unnest(ids) AS producer_id, ids FROM dup)
SELECT m.shared_title, m.producer_id,
  (SELECT string_agg(pt.type || ': ' || pt.title, ' | ' ORDER BY pt.type, pt.title)
    FROM producer_title pt WHERE pt.producer_id = m.producer_id) AS all_titles,
  (SELECT count(*) FROM anime_producer WHERE producer_id = m.producer_id) AS anime_count,
  (SELECT count(DISTINCT ap.anime_id) FROM anime_producer ap
    JOIN anime_producer o ON o.anime_id = ap.anime_id AND o.producer_id <> ap.producer_id
    WHERE ap.producer_id = m.producer_id AND o.producer_id = ANY (m.ids)) AS anime_shared_with_twin,
  (SELECT count(*) FROM producer_media WHERE producer_id = m.producer_id) AS media,
  (SELECT established FROM producer WHERE mal_id = m.producer_id) AS established,
  (SELECT string_agg(a.title, ' | ' ORDER BY a.mal_id) FROM (
     SELECT a.mal_id, a.title FROM anime_producer ap JOIN anime a ON a.mal_id = ap.anime_id
     WHERE ap.producer_id = m.producer_id ORDER BY a.mal_id LIMIT 3) a) AS sample_anime
FROM m ORDER BY m.shared_title, m.producer_id;

ROLLBACK;
