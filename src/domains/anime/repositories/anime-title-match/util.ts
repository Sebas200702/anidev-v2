/**
 * SQL conditions that match an anime by any of its titles.
 *
 * @module domains/anime/repositories/anime-title-match/util
 */
import { anime, animeTitleSynonym } from '@db/schemas/anime'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { searchContainsSql } from '@lib/db/text-rank'
import { sql, type SQL } from 'drizzle-orm'

/** Any title column of `anime` contains `query` (folded on both sides). */
const animeTitlesContain = (query: string): SQL =>
  sql`(${searchContainsSql(anime.title, query)}
    OR ${searchContainsSql(anime.titleEnglish, query)}
    OR ${searchContainsSql(anime.titleJapanese, query)})`

/**
 * Substring match of `query` against the canonical, English and Japanese
 * titles of `anime`, plus its synonyms, case-, accent- and
 * punctuation-insensitive (`search_fold()` on both sides).
 *
 * @remarks
 * Built as `mal_id IN (… UNION …)` so each branch is served by its own GIN
 * `pg_trgm` index (`BitmapOr` over the title columns, the synonym index);
 * an `OR EXISTS` across both forced a sequential scan of every anime. The
 * condition references the `anime` table: use it where that table is in
 * scope.
 *
 * @param query - Search term (trimmed here)
 */
export const animeTitleMatch = (query: string): SQL =>
  sql`${anime.malId} IN (
    SELECT ${anime.malId} FROM ${anime}
    WHERE ${animeTitlesContain(query)}
    UNION
    SELECT ${animeTitleSynonym.animeId} FROM ${animeTitleSynonym}
    WHERE ${searchContainsSql(animeTitleSynonym.title, query)}
  )`

/** Fail-closed parental floor of the `anime` table in scope (see {@link safeAnimeFloor}). */
export const safeRating = (): SQL => safeAnimeFloor(anime.malId, anime.rating)

/**
 * Subquery of the ids of non-adult anime whose title, English or Japanese
 * title, or any synonym contains `query`.
 *
 * @remarks
 * Used when another catalog (music, characters) is searched through the title
 * of its anime, so an adult anime never surfaces its related rows. Built as a
 * `UNION` of two branches so each one can use its own GIN `pg_trgm` index; a
 * single `OR EXISTS` condition (as in {@link animeTitleMatch}) forces the
 * planner to walk every relation row instead.
 *
 * @param query - Search term (trimmed here)
 * @returns `(SELECT mal_id …) UNION (SELECT anime_id …)`, for `IN (…)`
 */
export const safeAnimeIdsByTitle = (query: string): SQL =>
  sql`(
    SELECT ${anime.malId} FROM ${anime}
    WHERE ${animeTitlesContain(query)} AND ${safeRating()}
    UNION
    SELECT ${animeTitleSynonym.animeId} FROM ${animeTitleSynonym}
    INNER JOIN ${anime} ON ${anime.malId} = ${animeTitleSynonym.animeId}
    WHERE ${searchContainsSql(animeTitleSynonym.title, query)}
      AND ${safeRating()}
  )`
