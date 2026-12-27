/**
 * Filters and ranking of the music artist search.
 *
 * @module domains/music/repositories/artist-search/helpers
 */
import { artist } from '@db/schemas/artist'
import { music } from '@db/schemas/music'
import {
  relevanceOrderSql,
  searchContainsSql,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'
import { mergedNameMatchSql, mergedTierSql } from './merged-names'
import { musicIdsOnProvidersSql } from '@music/repositories/music-list'
import type { ArtistSearchFilters } from '@music/types'
import { and, asc, inArray, isNull, or, sql, type SQL } from 'drizzle-orm'

/**
 * Name condition of the search.
 *
 * @param query - Raw search term
 * @returns Folded contains (`search_fold()` on both sides: accents, case,
 *   punctuation; wildcards escaped), or `undefined` in browse mode (absent
 *   or blank term)
 */
export const artistNameMatchSql = (query?: string): SQL | undefined => {
  const term = query?.trim()
  return term ? searchContainsSql(artist.name, term) : undefined
}

/**
 * `WHERE` of search and browse: merged duplicates are never listed, and a
 * search also finds the kept artist by the names of those merged into it.
 */
export const artistWhereSql = (query?: string): SQL | undefined => {
  const term = query?.trim()
  return and(
    isNull(artist.mergedInto),
    term ? or(artistNameMatchSql(term), mergedNameMatchSql(term)) : undefined
  )
}

/**
 * `HAVING` of the grouped artist rows (one row per artist, joined to its
 * visible themes).
 *
 * @param filters - `type`, `minSongs`, `provider`
 * @param songs - The aggregated (visible) song count of the grouped row
 * @returns The combined condition, `undefined` without filters
 *
 * @remarks Aggregates keep the song count whole: `type` / `provider` only
 * require **one** matching theme, they do not narrow what `songs` counts.
 */
export const artistHavingSql = (
  { type, minSongs, provider }: ArtistSearchFilters,
  songs: SQL
): SQL | undefined => {
  const conditions: SQL[] = []
  if (type) conditions.push(sql`bool_or(${music.type} = ${type})`)
  if (minSongs != null) conditions.push(sql`${songs} >= ${minSongs}`)
  if (provider?.length) {
    conditions.push(
      sql`bool_or(${inArray(music.id, musicIdsOnProvidersSql(provider))})`
    )
  }
  return conditions.length ? and(...conditions) : undefined
}

/**
 * ORDER BY of the artist search: closest name first, then the artist with
 * the most (visible) songs, the most similar and the shortest name.
 *
 * @param query - Raw search term
 * @param songs - The aggregated song count of the grouped row
 */
export const artistSearchOrderSql = (query: string, songs: SQL): SQL[] => {
  const name = sql`${artist.name}`
  return relevanceOrderSql({
    tier: sql`LEAST(${textMatchTierSql(name, query)}, ${mergedTierSql(query)})`,
    popularity: songs,
    similarity: textSimilaritySql(name, query),
    length: sql`length(${artist.name})`,
    id: sql`${artist.id}`,
  })
}

/**
 * ORDER BY of a search or browse page.
 *
 * @param filters - `query` and `sort`
 * @param songs - The aggregated song count of the grouped row
 *
 * @remarks `name` is alphabetical; `songs` (and `relevance` without a query)
 * ranks by song count, then name; `relevance` with a query (the default)
 * uses {@link artistSearchOrderSql}. `id` always breaks ties.
 */
export const artistListOrderSql = (
  { query, sort }: ArtistSearchFilters,
  songs: SQL
): SQL[] => {
  if (sort === 'name') return [asc(artist.name), asc(artist.id)]

  const term = query?.trim()
  if (term && sort !== 'songs') return artistSearchOrderSql(term, songs)

  return [sql`${songs} desc nulls last`, asc(artist.name), asc(artist.id)]
}
