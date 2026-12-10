-- Read-only data-quality audit of the catalog database.
--
-- Why: gives one row per known inconsistency so a run before and after each
-- reconcile script can be diffed line by line (fixed findings drop to 0).
-- Runs unchanged on local and production; it only SELECTs inside a READ ONLY
-- transaction that is rolled back, so it cannot write.
--
-- Run: psql -At -F, -f scripts/db/audit/audit.sql
-- Output: domain,finding,count  (ordered by domain, finding)
-- Finding keys are stable snake_case; never rename one, add new ones instead.
\set QUIET on
BEGIN READ ONLY;

SELECT domain, finding, count FROM (
  -- ===== parental: anime that leak into the `safe` floor =====
  SELECT 'parental' AS domain, 'hentai_genre_rating_not_rx' AS finding, count(*)::bigint AS count
  FROM anime a
  WHERE EXISTS (SELECT 1 FROM anime_genre ag JOIN genre g ON g.mal_id = ag.genre_id
                WHERE ag.anime_id = a.mal_id AND g.name = 'Hentai')
    AND (a.rating IS NULL OR a.rating <> 'Rx - Hentai')
  UNION ALL
  SELECT 'parental', 'null_rating_erotica_genre', count(*)
  FROM anime a
  WHERE a.rating IS NULL
    AND EXISTS (SELECT 1 FROM anime_genre ag JOIN genre g ON g.mal_id = ag.genre_id
                WHERE ag.anime_id = a.mal_id AND g.name = 'Erotica')

  -- ===== fixtures: e2e/test rows (reported only, never deleted) =====
  UNION ALL SELECT 'fixtures', 'anime_e2e_ids', count(*) FROM anime WHERE mal_id BETWEEN 999000000 AND 999999999
  UNION ALL SELECT 'fixtures', 'music_e2e_ids', count(*) FROM music WHERE id BETWEEN 999000000 AND 999999999
  UNION ALL SELECT 'fixtures', 'character_e2e_ids', count(*) FROM character WHERE mal_id BETWEEN 999000000 AND 999999999
  UNION ALL SELECT 'fixtures', 'staff_e2e_ids', count(*) FROM staff WHERE mal_id BETWEEN 999000000 AND 999999999
  UNION ALL SELECT 'fixtures', 'producer_e2e_ids', count(*) FROM producer WHERE mal_id BETWEEN 999000000 AND 999999999
  UNION ALL SELECT 'fixtures', 'manga_e2e_ids', count(*) FROM manga WHERE mal_id BETWEEN 999000000 AND 999999999
  UNION ALL SELECT 'fixtures', 'genre_e2e_ids', count(*) FROM genre WHERE mal_id IN (990001, 999000011)

  -- ===== vocabulary: values outside the canonical sets =====
  UNION ALL SELECT 'vocabulary', 'anime_character_role_noncanonical', count(*)
    FROM anime_character WHERE role IS NULL OR role NOT IN ('Main', 'Supporting', 'Background')
  UNION ALL SELECT 'vocabulary', 'manga_character_role_noncanonical', count(*)
    FROM manga_character WHERE role IS NULL OR role NOT IN ('Main', 'Supporting', 'Background')
  UNION ALL SELECT 'vocabulary', 'anime_relation_type_noncanonical', count(*)
    FROM anime_relation
    WHERE relation_type NOT IN ('Sequel', 'Prequel', 'Side Story', 'Alternative Setting', 'Alternative Version',
                                'Parent Story', 'Full Story', 'Spin-off', 'Summary', 'Character', 'Adaptation', 'Other')
  UNION ALL SELECT 'vocabulary', 'manga_relation_type_noncanonical', count(*)
    FROM manga_relation
    WHERE relation_type NOT IN ('Sequel', 'Prequel', 'Side Story', 'Alternative Setting', 'Alternative Version',
                                'Parent Story', 'Full Story', 'Spin-off', 'Summary', 'Character', 'Adaptation', 'Other')
  UNION ALL SELECT 'vocabulary', 'manga_status_not_lowercase', count(*)
    FROM manga WHERE status IS NOT NULL AND status <> lower(status)
  UNION ALL SELECT 'vocabulary', 'music_type_noncanonical', count(*)
    FROM music WHERE type IS NULL OR type NOT IN ('OP', 'ED')

  -- ===== duplicates =====
  UNION ALL SELECT 'duplicates', 'anime_character_pair_dupes', count(*) FROM (
    SELECT 1 FROM anime_character GROUP BY anime_id, character_id HAVING count(*) > 1) t
  UNION ALL SELECT 'duplicates', 'manga_character_pair_dupes', count(*) FROM (
    SELECT 1 FROM manga_character GROUP BY manga_id, character_id HAVING count(*) > 1) t
  UNION ALL SELECT 'duplicates', 'anime_relation_case_dupes', count(*) FROM (
    SELECT 1 FROM anime_relation GROUP BY anime_id, related_anime_id, lower(relation_type) HAVING count(*) > 1) t
  UNION ALL SELECT 'duplicates', 'manga_relation_case_dupes', count(*) FROM (
    SELECT 1 FROM manga_relation GROUP BY manga_id, related_manga_id, lower(relation_type) HAVING count(*) > 1) t
  -- Contradictory pairs only: Prequel and Sequel on the same direction of one
  -- pair, with no 'Other' (same class as manual-cases/06-relation-combos.sql).
  -- Other multi-type pairs are legitimate (MAL lists one entry under several
  -- relation groups) and 'Other' next to a specific type is handled by 05.
  UNION ALL SELECT 'duplicates', 'anime_relation_conflicting_types', count(*) FROM (
    SELECT 1 FROM anime_relation GROUP BY anime_id, related_anime_id
    HAVING count(DISTINCT lower(relation_type)) > 1
      AND bool_or(relation_type = 'Prequel') AND bool_or(relation_type = 'Sequel')
      AND NOT bool_or(relation_type = 'Other')) t
  UNION ALL SELECT 'duplicates', 'manga_relation_conflicting_types', count(*) FROM (
    SELECT 1 FROM manga_relation GROUP BY manga_id, related_manga_id
    HAVING count(DISTINCT lower(relation_type)) > 1
      AND bool_or(relation_type = 'Prequel') AND bool_or(relation_type = 'Sequel')
      AND NOT bool_or(relation_type = 'Other')) t
  UNION ALL SELECT 'duplicates', 'anime_self_relations', count(*) FROM anime_relation WHERE anime_id = related_anime_id
  UNION ALL SELECT 'duplicates', 'manga_self_relations', count(*) FROM manga_relation WHERE manga_id = related_manga_id
  UNION ALL SELECT 'duplicates', 'character_synthetic_with_mal_twin', count(*)
    FROM character s
    WHERE s.mal_id >= 1000000000 AND s.anilist_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM character m WHERE m.anilist_id = s.anilist_id AND m.mal_id < 1000000000)
  UNION ALL SELECT 'duplicates', 'music_synthetic_with_mal_twin', count(*)
    FROM music s
    WHERE s.id >= 1000000000
      AND EXISTS (SELECT 1 FROM anime_music sa
                  JOIN anime_music ma ON ma.anime_id = sa.anime_id AND ma.music_id <> sa.music_id
                  JOIN music m ON m.id = ma.music_id AND m.id < 1000000000
                  WHERE sa.music_id = s.id
                    AND lower(trim(m.title)) = lower(trim(s.title)) AND m.type = s.type)
  UNION ALL SELECT 'duplicates', 'music_same_title_type_in_anime', count(*) FROM (
    SELECT 1 FROM anime_music am JOIN music m ON m.id = am.music_id
    GROUP BY am.anime_id, lower(trim(m.title)), m.type HAVING count(DISTINCT m.id) > 1) t
  -- A NULL sequence is "unnumbered", not a collision; a shared number is also
  -- legitimate when every song has a distinct non-empty `episodes` text (the
  -- songs play in different episode ranges; same rule as manual-cases/07).
  UNION ALL SELECT 'duplicates', 'anime_music_sequence_collisions', count(*) FROM (
    SELECT 1 FROM anime_music am JOIN music m ON m.id = am.music_id
    WHERE am.sequence IS NOT NULL
    GROUP BY am.anime_id, m.type, am.sequence
    HAVING count(*) > 1
      AND NOT (count(DISTINCT nullif(trim(am.episodes), '')) = count(*)
               AND count(*) FILTER (WHERE nullif(trim(am.episodes), '') IS NULL) = 0)) t
  UNION ALL SELECT 'duplicates', 'artist_name_dupes', count(*) FROM (
    SELECT 1 FROM artist GROUP BY lower(trim(name)) HAVING count(*) > 1) t
  UNION ALL SELECT 'duplicates', 'artist_mal_id_dupes', count(*) FROM (
    SELECT 1 FROM artist WHERE mal_id IS NOT NULL GROUP BY mal_id HAVING count(*) > 1) t
  -- Primary title = the producer's first stored title (lowest id); later rows
  -- are aliases appended by other sources and may legitimately coincide.
  UNION ALL SELECT 'duplicates', 'producer_default_title_dupes', count(*) FROM (
    SELECT 1 FROM (SELECT DISTINCT ON (producer_id) producer_id, title
                   FROM producer_title WHERE type = 'Default'
                   ORDER BY producer_id, id) p
    GROUP BY lower(trim(title)) HAVING count(*) > 1) t
  UNION ALL SELECT 'duplicates', 'anime_synonym_dupes', count(*) FROM (
    SELECT 1 FROM anime_title_synonym GROUP BY anime_id, title HAVING count(*) > 1) t
  UNION ALL SELECT 'duplicates', 'anime_synonym_equals_title', count(*)
    FROM anime_title_synonym s JOIN anime a ON a.mal_id = s.anime_id
    WHERE s.title = a.title OR s.title = a.title_english
  UNION ALL SELECT 'duplicates', 'manga_synonym_dupes', count(*) FROM (
    SELECT 1 FROM manga_title_synonym GROUP BY manga_id, title HAVING count(*) > 1) t

  -- ===== taxonomy: themes/demographics stored as genres =====
  -- Boys Love / Girls Love are also MAL demographics but intentionally stay
  -- genres (MAL lists them as genres; `/search?genre=Boys Love` must keep
  -- working), so they are excluded from the demographic findings below.
  UNION ALL SELECT 'taxonomy', 'genre_rows_named_as_theme', count(*)
    FROM genre g WHERE lower(g.name) IN (SELECT lower(name) FROM theme)
  UNION ALL SELECT 'taxonomy', 'genre_rows_named_as_demographic', count(*)
    FROM genre g WHERE lower(g.name) IN (SELECT lower(name) FROM demographic)
      AND g.name NOT IN ('Boys Love', 'Girls Love')
  UNION ALL SELECT 'taxonomy', 'anime_genre_links_misplaced', count(*)
    FROM anime_genre ag JOIN genre g ON g.mal_id = ag.genre_id
    WHERE lower(g.name) IN (SELECT lower(name) FROM theme UNION SELECT lower(name) FROM demographic)
      AND g.name NOT IN ('Boys Love', 'Girls Love')
  UNION ALL SELECT 'taxonomy', 'manga_genre_links_misplaced', count(*)
    FROM manga_genre mg JOIN genre g ON g.mal_id = mg.genre_id
    WHERE lower(g.name) IN (SELECT lower(name) FROM theme UNION SELECT lower(name) FROM demographic)
      AND g.name NOT IN ('Boys Love', 'Girls Love')
  UNION ALL SELECT 'taxonomy', 'genre_name_dupes', count(*) FROM (
    SELECT 1 FROM genre GROUP BY lower(name) HAVING count(*) > 1) t
  UNION ALL SELECT 'taxonomy', 'genre_non_genre_junk_rows', count(*) FROM genre WHERE name ILIKE 'Eligible Titles%'

  -- ===== external_ids: report only, not auto-fixed =====
  -- tvdb_id is not reported: it is a series-level id shared by seasons.
  UNION ALL SELECT 'external_ids', 'anilist_id_dupe_groups', count(*) FROM (
    SELECT 1 FROM anime_external_ids WHERE anilist_id IS NOT NULL GROUP BY anilist_id HAVING count(*) > 1) t
  UNION ALL SELECT 'external_ids', 'ann_id_dupe_groups', count(*) FROM (
    SELECT 1 FROM anime_external_ids WHERE ann_id IS NOT NULL GROUP BY ann_id HAVING count(*) > 1) t

  -- ===== coverage: gaps needing new source data (report only) =====
  UNION ALL SELECT 'coverage', 'anime_without_studio_role', count(*)
    FROM anime a WHERE NOT EXISTS (SELECT 1 FROM anime_producer ap WHERE ap.anime_id = a.mal_id AND ap.role = 'studio')
  UNION ALL SELECT 'coverage', 'anime_score_null', count(*) FROM anime WHERE score IS NULL
  UNION ALL SELECT 'coverage', 'airing_anime_broadcast_day_null', count(*)
    FROM anime WHERE status = 'Currently Airing' AND broadcast_day IS NULL
  UNION ALL SELECT 'coverage', 'episode_placeholder_title', count(*)
    FROM episode
    WHERE btrim(title) ~* '^("?episode\s*#?\d+"?|complete movie|untitled|tba|ova|oad|#\s*\d+|act\s*\d+)$'
  -- Currently Airing is excluded: the MAL episode count lags the real one.
  UNION ALL SELECT 'coverage', 'episode_over_anime_limit', count(*)
    FROM episode e JOIN anime a ON a.mal_id = e.anime_id
    WHERE a.episodes > 0 AND e.number > a.episodes
      AND a.status IS DISTINCT FROM 'Currently Airing'
  UNION ALL SELECT 'coverage', 'episode_aired_outside_anime_range', count(*)
    FROM episode e JOIN anime a ON a.mal_id = e.anime_id
    WHERE e.aired ~ '^\d{4}-\d{2}-\d{2}'
      AND ((a.aired_from IS NOT NULL AND left(e.aired, 10)::date < a.aired_from::date)
        OR (a.aired_to IS NOT NULL AND left(e.aired, 10)::date > a.aired_to::date))
  UNION ALL SELECT 'coverage', 'character_without_about', count(*)
    FROM character WHERE about IS NULL OR trim(about) = ''
  UNION ALL SELECT 'coverage', 'staff_without_about', count(*)
    FROM staff WHERE about IS NULL OR trim(about) = ''
) findings
ORDER BY domain, finding;

ROLLBACK;
