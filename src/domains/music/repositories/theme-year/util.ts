/**
 * The year of a theme: the year of its anime (`anime_music` → `anime.year`).
 *
 * @module domains/music/repositories/theme-year/util
 * @remarks `music.release_date` is not filled; a theme shared by several anime
 * has them all in the same year.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { and, eq, gte, inArray, lte, type SQL, sql } from 'drizzle-orm'
import type { ThemeYearBounds } from './types'

/**
 * Scalar subquery with the year of the outer `music` row, `null` when it has
 * no anime with a year.
 *
 * @remarks Correlates on `music.id`: in a select list, use it only in a query
 * with joins (Drizzle drops table names from single-table selections).
 */
export const themeYearSql = (): SQL<number | null> =>
  sql<number | null>`(select max(${anime.year}) from ${animeMusic}
    inner join ${anime} on ${anime.malId} = ${animeMusic.animeId}
    where ${animeMusic.musicId} = ${music.id})`

/**
 * Themes with an anime whose year meets every given bound.
 *
 * @param bounds - Exact `year` and/or an inclusive range, either end open
 * @returns The condition, or `undefined` without bounds
 */
export const themeInYearsSql = ({
  year,
  yearFrom,
  yearTo,
}: ThemeYearBounds): SQL | undefined => {
  const conditions = [
    ...(year != null ? [eq(anime.year, year)] : []),
    ...(yearFrom != null ? [gte(anime.year, yearFrom)] : []),
    ...(yearTo != null ? [lte(anime.year, yearTo)] : []),
  ]
  if (!conditions.length) return undefined

  return inArray(
    music.id,
    db
      .select({ id: animeMusic.musicId })
      .from(animeMusic)
      .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
      .where(and(...conditions))
  )
}
