-- Manual cases 3/7: real songs repeated under the same anime + title + type
-- (finding music_same_title_type_in_anime) that 04-music.sql did not merge.
-- One row per song. group_class / row_class sub-classify the groups:
--   group_class: all_null_sequence | one_sequenced_plus_null_fragments |
--                sequenced_share_seq_exact_twins | sequenced_share_seq_differ |
--                sequenced_distinct_seq
--   row_class:   anchor (has sequence) | null_subset_of_anchor (artists are a
--                subset of an anchor's) | null_not_subset_of_anchor |
--                null_no_anchor
--   exact_twin:  another song of the group has the same sequence, artist set
--                and normalized episodes.
-- Read-only. Run: psql --csv -f 03-music-groups.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH r AS (
  SELECT am.anime_id, lower(trim(m.title)) AS k, m.type, m.id, m.title, am.sequence,
    am.episodes,
    nullif(regexp_replace(lower(coalesce(am.episodes, '')),
      '\m(episodes?|eps?)\M\.?|\s', '', 'g'), '') AS en,
    coalesce((SELECT array_agg(artist_id ORDER BY artist_id) FROM music_artist
      WHERE music_id = m.id), '{}'::int[]) AS arts
  FROM anime_music am JOIN music m ON m.id = am.music_id
), g AS (
  SELECT r.* FROM r JOIN (SELECT anime_id, k, type FROM r GROUP BY 1, 2, 3
    HAVING count(DISTINCT id) > 1) x USING (anime_id, k, type)
), tw AS (
  SELECT DISTINCT a.id FROM g a JOIN g b ON b.anime_id = a.anime_id AND b.k = a.k
    AND b.type = a.type AND b.id <> a.id AND a.sequence = b.sequence
    AND a.arts = b.arts AND a.en IS NOT DISTINCT FROM b.en
), gc AS (
  SELECT anime_id, k, type, count(*) AS n, count(*) FILTER (WHERE sequence IS NOT NULL) AS anchors,
    count(DISTINCT sequence) AS dseq, bool_or(id IN (SELECT id FROM tw)) AS has_twins
  FROM g GROUP BY 1, 2, 3
)
SELECT g.anime_id, a.title AS anime_title, g.type, g.title,
  CASE WHEN c.anchors = 0 THEN 'all_null_sequence'
       WHEN c.anchors = 1 THEN 'one_sequenced_plus_null_fragments'
       WHEN c.dseq < c.anchors AND c.has_twins THEN 'sequenced_share_seq_exact_twins'
       WHEN c.dseq < c.anchors THEN 'sequenced_share_seq_differ'
       ELSE 'sequenced_distinct_seq' END AS group_class,
  g.id AS song_id, g.sequence, g.episodes,
  CASE WHEN g.sequence IS NOT NULL THEN 'anchor'
       WHEN c.anchors = 0 THEN 'null_no_anchor'
       WHEN EXISTS (SELECT 1 FROM g x WHERE x.anime_id = g.anime_id AND x.k = g.k
         AND x.type = g.type AND x.sequence IS NOT NULL AND g.arts <@ x.arts)
         THEN 'null_subset_of_anchor'
       ELSE 'null_not_subset_of_anchor' END AS row_class,
  (g.id IN (SELECT id FROM tw)) AS exact_twin,
  (SELECT string_agg(ar.name, '; ' ORDER BY ar.name) FROM music_artist x
    JOIN artist ar ON ar.id = x.artist_id WHERE x.music_id = g.id) AS artists,
  (SELECT count(*) FROM music_stream WHERE music_id = g.id) AS streams,
  (SELECT count(*) FROM music_media WHERE music_id = g.id) AS media,
  (SELECT count(*) FROM music_version WHERE music_id = g.id) AS versions
FROM g JOIN gc c USING (anime_id, k, type) JOIN anime a ON a.mal_id = g.anime_id
ORDER BY g.anime_id, g.k, g.type, g.id;

ROLLBACK;
