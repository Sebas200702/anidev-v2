/**
 * ORDER BY builder for paginated music list queries.
 *
 * @module domains/music/repositories/music-list/sort
 */
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import {
  INDIRECT_MATCH_TIER,
  relevanceOrderSql,
  textMatchTierSql,
  textSimilaritySql,
} from '@lib/db/text-rank'
import type { MusicListFilters } from '@music/types'
import { asc, sql, type SQL } from 'drizzle-orm'
import { musicTitleMatchSql } from './filters'

/** Members of the most popular anime the theme belongs to. */
const themePopularitySql = (): SQL =>
  sql`(SELECT max(${anime.members}) FROM ${animeMusic}
    INNER JOIN ${anime} ON ${anime.malId} = ${animeMusic.animeId}
    WHERE ${animeMusic.musicId} = ${music.id})`

/** Search ranking of `term`, or `undefined` when nothing searchable is left. */
const relevanceSql = (term: string): SQL[] | undefined => {
  const titleMatch = musicTitleMatchSql(term)
  if (!titleMatch) return undefined

  const title = sql`${music.title}`
  return relevanceOrderSql({
    tier: sql`(CASE WHEN ${titleMatch} THEN ${textMatchTierSql(title, term)}
      ELSE ${sql.raw(String(INDIRECT_MATCH_TIER))} END)`,
    popularity: themePopularitySql(),
    similarity: textSimilaritySql(title, term),
    length: sql`length(${music.title})`,
    id: sql`${music.id}`,
  })
}

/**
 * Builds the ORDER BY fragments of a music list.
 *
 * @param filters - `query` of a search (absent when browsing) and `sort`
 * @returns Fragments for `.orderBy(...)`
 *
 * @remarks
 * | `sort` | Order |
 * |--------|-------|
 * | `year` | newest `release_date` first, undated themes last |
 * | `title` | alphabetical title, blank or untitled themes last |
 * | `popularity` | members of the theme's most popular anime, unknown last |
 * | `relevance` / absent | search ranking with a query, else stable `id` |
 *
 * The search ranking puts themes whose title matches by their tier
 * ({@link textMatchTierSql}) and themes found only through their anime's
 * title last ({@link INDIRECT_MATCH_TIER}); ties go to the theme of the most
 * popular anime, then similarity and title length. `id` always comes last so
 * `LIMIT`/`OFFSET` pages stay stable.
 */
export const buildMusicListSort = ({
  query,
  sort,
}: Pick<MusicListFilters, 'query' | 'sort'>): SQL[] => {
  if (sort === 'year') {
    return [sql`${music.releaseDate} desc nulls last`, asc(music.id)]
  }
  if (sort === 'popularity') {
    return [sql`${themePopularitySql()} desc nulls last`, asc(music.id)]
  }
  if (sort === 'title') {
    // Blank titles sort with the untitled ones, after every real title.
    return [
      sql`nullif(btrim(${music.title}), '') asc nulls last`,
      asc(music.id),
    ]
  }

  const term = query?.trim()
  return (term && relevanceSql(term)) || [asc(music.id)]
}
