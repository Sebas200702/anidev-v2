/**
 * The `safe` parental floor as one reusable SQL predicate.
 *
 * @module domains/anime/repositories/parental-floor/util
 */
import {
  ADULT_GENRES,
  ADULT_GENRES_WHEN_UNRATED,
  ADULT_RATINGS,
} from '@anime/constants'
import { sql, type SQL, type SQLWrapper } from 'drizzle-orm'

/** Bound list of a constant array (`$1, $2, …`) for `IN (…)`. */
const boundList = (values: readonly string[]): SQL =>
  sql.join(
    values.map((value) => sql.param(value)),
    sql.raw(', ')
  )

/**
 * Predicate that is true when an anime may appear in the `safe` catalog.
 *
 * @param animeId - Column or SQL fragment holding the anime MAL id
 * @param rating - Column or SQL fragment holding the anime rating
 * @returns Drizzle `SQL` to `AND` into a `WHERE`
 *
 * @remarks
 * An anime is hidden when its rating is in `ADULT_RATINGS`, it has a genre in
 * `ADULT_GENRES` (any rating), or its rating is NULL and it has a genre in
 * `ADULT_GENRES_WHEN_UNRATED`. Genres are checked with a correlated
 * `NOT EXISTS` over `anime_genre` (primary key `(anime_id, genre_id)`), so rows
 * are never duplicated. Inner tables use their own aliases, so the predicate
 * is safe next to a joined `genre` table. Fragments, not only columns, are
 * accepted so raw-SQL queries with table aliases can reuse it.
 *
 * @example
 * ```ts
 * where(safeAnimeFloor(anime.malId, anime.rating))
 * ```
 */
export const safeAnimeFloor = (animeId: SQLWrapper, rating: SQLWrapper): SQL =>
  sql`(
    (${rating} IS NULL OR ${rating} NOT IN (${boundList(ADULT_RATINGS)}))
    AND NOT EXISTS (
      SELECT 1 FROM anime_genre adult_ag
      INNER JOIN genre adult_g ON adult_g.mal_id = adult_ag.genre_id
      WHERE adult_ag.anime_id = ${animeId}
      AND (
        adult_g.name IN (${boundList(ADULT_GENRES)})
        OR (${rating} IS NULL AND adult_g.name IN (${boundList(ADULT_GENRES_WHEN_UNRATED)}))
      )
    )
  )`
