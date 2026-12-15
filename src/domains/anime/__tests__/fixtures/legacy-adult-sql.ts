/**
 * The pre-`is_adult` parental-floor SQL, kept verbatim for equivalence specs.
 *
 * @module domains/anime/__tests__/fixtures/legacy-adult-sql
 * @remarks
 * Integration specs run these per-row subplans next to the stored flags and
 * assert identical results. Never import this from application code.
 */

/** Legacy `safeAnimeFloor` for an anime alias (`a`). */
export const legacySafeAnime = (a = 'a'): string => `(
  (${a}.rating IS NULL OR ${a}.rating NOT IN ('Rx - Hentai'))
  AND NOT EXISTS (
    SELECT 1 FROM anime_genre adult_ag
    INNER JOIN genre adult_g ON adult_g.mal_id = adult_ag.genre_id
    WHERE adult_ag.anime_id = ${a}.mal_id
    AND (adult_g.name IN ('Hentai')
      OR (${a}.rating IS NULL AND adult_g.name IN ('Erotica')))
  )
)`

/** Legacy manga adult filter for a manga alias (`m`). */
export const legacySafeManga = (m = 'm'): string => `NOT EXISTS (
  SELECT 1 FROM manga_genre mg JOIN genre g ON g.mal_id = mg.genre_id
  WHERE mg.manga_id = ${m}.mal_id AND g.name IN ('Hentai', 'Erotica')
)`

/** Legacy `safeMusicFilter` for a music alias (`mu`). */
export const legacySafeMusic = (mu = 'mu'): string => {
  const linked = (condition: string) => `SELECT 1 FROM anime_music am
    INNER JOIN anime a ON a.mal_id = am.anime_id
    WHERE am.music_id = ${mu}.id AND ${condition}`
  return `(NOT EXISTS (${linked(`NOT ${legacySafeAnime('a')}`)})
    OR EXISTS (${linked(legacySafeAnime('a'))}))`
}

/** Legacy per-row popularity of a music alias (`mu`). */
export const legacyMusicPopularity = (mu = 'mu'): string =>
  `(SELECT max(a.members) FROM anime_music am
    INNER JOIN anime a ON a.mal_id = am.anime_id
    WHERE am.music_id = ${mu}.id)`
