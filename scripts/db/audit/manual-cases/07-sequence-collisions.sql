-- Manual cases 7/7: several songs with the same (anime, type, sequence)
-- (finding anime_music_sequence_collisions). One row per collision group.
-- Class:
--   null_sequence_real        : sequence NULL, only real songs (unnumbered)
--   null_sequence_synthetic   : sequence NULL, at least one AniList-synthetic song
--   synthetic_vs_real         : a synthetic and a real song share a number
--                               (AniList/AnimeThemes numbering vs MAL numbering)
--   synthetic_only            : only synthetic songs share the number
--   real_same_title           : real songs, one title (versions / twins)
--   real_different_title      : real songs with different titles share a number
-- split_by_episodes: every song has a distinct non-empty episodes text, so
-- the number is shared by songs that play in different episode ranges.
-- Read-only. Run: psql --csv -f 07-sequence-collisions.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

SELECT am.anime_id, a.title AS anime_title, m.type, am.sequence,
  CASE WHEN am.sequence IS NULL AND bool_or(m.id >= 1000000000) THEN 'null_sequence_synthetic'
       WHEN am.sequence IS NULL THEN 'null_sequence_real'
       WHEN bool_or(m.id >= 1000000000) AND bool_and(m.id >= 1000000000) THEN 'synthetic_only'
       WHEN bool_or(m.id >= 1000000000) THEN 'synthetic_vs_real'
       WHEN count(DISTINCT lower(trim(m.title))) = 1 THEN 'real_same_title'
       ELSE 'real_different_title' END AS class,
  count(*) AS songs,
  (count(DISTINCT nullif(trim(am.episodes), '')) = count(*)
    AND count(*) FILTER (WHERE nullif(trim(am.episodes), '') IS NULL) = 0) AS split_by_episodes,
  string_agg(m.id || ':' || left(m.title, 40), ' | ' ORDER BY m.id) AS songs_detail,
  string_agg(coalesce(nullif(trim(am.episodes), ''), '-'), ' | ' ORDER BY m.id) AS episodes_detail
FROM anime_music am JOIN music m ON m.id = am.music_id JOIN anime a ON a.mal_id = am.anime_id
GROUP BY am.anime_id, a.title, m.type, am.sequence HAVING count(*) > 1
ORDER BY class, am.anime_id, m.type, am.sequence;

ROLLBACK;
