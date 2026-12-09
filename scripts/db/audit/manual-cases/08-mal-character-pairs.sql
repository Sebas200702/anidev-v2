-- Manual cases 8/8: pairs of real MAL character rows that are the same person
-- (rule 8, "Revisar pares MAL"). Both rows carry the same anilist_id and the
-- same name token-set (name lowercased, commas/dots dropped, tokens sorted, so
-- "Haruno, Sakura" = "Sakura Haruno"). Defined on the real rows only: it does
-- not depend on the AniList-synthetic row 05-manual.sql merges away, and it
-- contains the 37 pairs that were hidden behind one synthetic character each
-- (e.g. 145 vs 16847). It also lists every other real-real pair that shares
-- an anilist_id and a name; `shared_works` > 0 means both rows are linked to
-- the same anime or manga (a stronger duplicate signal). Fixtures are skipped.
-- One row per pair (id_a < id_b). Read-only.
-- Run: psql --csv -f 08-mal-character-pairs.sql
\set QUIET on
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH real AS (
  SELECT c.mal_id, c.name, c.anilist_id,
    (SELECT string_agg(t, ' ' ORDER BY t)
       FROM unnest(string_to_array(lower(regexp_replace(c.name, '[,.]', ' ', 'g')), ' ')) t
      WHERE t <> '') AS ntok,
    (c.about IS NOT NULL AND trim(c.about) <> '') AS has_about,
    EXISTS (SELECT 1 FROM character_media cm WHERE cm.character_id = c.mal_id) AS has_image,
    (SELECT count(*) FROM anime_character WHERE character_id = c.mal_id) AS anime_links,
    (SELECT count(*) FROM manga_character WHERE character_id = c.mal_id) AS manga_links
  FROM character c
  WHERE c.anilist_id IS NOT NULL AND c.mal_id < 1000000000
    AND c.mal_id NOT BETWEEN 999000000 AND 999999999
), pairs AS (
  SELECT a.mal_id AS id_a, b.mal_id AS id_b, a.anilist_id,
    a.name AS name_a, b.name AS name_b,
    a.anime_links AS anime_links_a, a.manga_links AS manga_links_a,
    b.anime_links AS anime_links_b, b.manga_links AS manga_links_b,
    a.has_about AS about_a, b.has_about AS about_b,
    a.has_image AS image_a, b.has_image AS image_b,
    (a.mal_id = a.anilist_id) AS mal_id_a_is_anilist_id,
    (b.mal_id = b.anilist_id) AS mal_id_b_is_anilist_id
  FROM real a JOIN real b
    ON b.anilist_id = a.anilist_id AND b.ntok = a.ntok AND b.mal_id > a.mal_id
)
SELECT p.*,
  (SELECT count(*) FROM (
     SELECT anime_id FROM anime_character WHERE character_id = p.id_a
     INTERSECT SELECT anime_id FROM anime_character WHERE character_id = p.id_b) s)
  + (SELECT count(*) FROM (
     SELECT manga_id FROM manga_character WHERE character_id = p.id_a
     INTERSECT SELECT manga_id FROM manga_character WHERE character_id = p.id_b) s) AS shared_works
FROM pairs p
ORDER BY p.id_a, p.id_b;

ROLLBACK;
