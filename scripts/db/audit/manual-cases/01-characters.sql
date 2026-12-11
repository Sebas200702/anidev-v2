-- Manual cases 1/7: synthetic characters (mal_id >= 1e9) whose anilist_id is
-- shared by SEVERAL real MAL rows, so 02-entities.sql skipped them (finding
-- character_synthetic_with_mal_twin). One row per (synthetic, candidate).
-- Read-only. Run: psql --csv -f 01-characters.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH norm AS (
  SELECT c.mal_id, c.name, c.anilist_id, c.about, c.name_kanji,
    (SELECT string_agg(t, ' ' ORDER BY t)
       FROM unnest(string_to_array(lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t
      WHERE t <> '') AS ntok
  FROM character c WHERE c.anilist_id IS NOT NULL
), pairs AS (
  SELECT s.mal_id AS synthetic_id, s.name AS synthetic_name, s.anilist_id,
    m.mal_id AS candidate_mal_id, m.name AS candidate_name,
    (s.ntok = m.ntok) AS same_name, (m.mal_id = s.anilist_id) AS mal_id_equals_anilist_id,
    (m.about IS NOT NULL AND trim(m.about) <> '') AS candidate_has_about,
    EXISTS (SELECT 1 FROM character_media cm WHERE cm.character_id = m.mal_id) AS candidate_has_image,
    (SELECT count(*) FROM anime_character WHERE character_id = m.mal_id) AS candidate_anime_links,
    (SELECT count(*) FROM manga_character WHERE character_id = m.mal_id) AS candidate_manga_links
  FROM norm s JOIN norm m ON m.anilist_id = s.anilist_id AND m.mal_id < 1000000000
  WHERE s.mal_id >= 1000000000
), grp AS (
  SELECT synthetic_id, count(*) AS n_candidates,
    count(*) FILTER (WHERE same_name) AS n_same_name,
    count(*) FILTER (WHERE mal_id_equals_anilist_id) AS n_id_match
  FROM pairs GROUP BY synthetic_id HAVING count(*) > 1
)
SELECT p.synthetic_id, p.synthetic_name, p.anilist_id,
  CASE WHEN g.n_same_name = g.n_candidates THEN 'same_person_mal_duplicates'
       WHEN g.n_same_name = 0 THEN 'different_characters_bad_anilist_id'
       ELSE 'mixed' END AS class,
  g.n_candidates, g.n_id_match,
  (SELECT count(*) FROM anime_character WHERE character_id = p.synthetic_id) AS synthetic_anime_links,
  (SELECT count(*) FROM manga_character WHERE character_id = p.synthetic_id) AS synthetic_manga_links,
  (SELECT count(*) FROM character_voice_actor WHERE character_id = p.synthetic_id) AS synthetic_va_links,
  (SELECT count(*) FROM character_media WHERE character_id = p.synthetic_id) AS synthetic_images,
  p.candidate_mal_id, p.candidate_name, p.same_name, p.mal_id_equals_anilist_id,
  p.candidate_anime_links, p.candidate_manga_links, p.candidate_has_about, p.candidate_has_image
FROM pairs p JOIN grp g USING (synthetic_id)
ORDER BY p.synthetic_id, p.candidate_mal_id;

ROLLBACK;
