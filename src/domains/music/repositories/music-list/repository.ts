/**
 * Data access and filter builders for paginated music list queries.
 *
 * @module domains/music/repositories/music-list/repository
 */
import { db } from '@db/client'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { safeAnimeIdsByTitle } from '@anime/repositories/anime-title-match'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { musicArtist } from '@db/schemas/music-relations'
import { dbError } from '@shared/errors/db-errors'
import { escapeLikePattern } from '@utils/string/escape-like-pattern'
import { normalizeString } from '@utils/string/normalize-string-util'
import type { MusicDB, MusicListFilters } from '@music/types'
import type { MusicListFilterParams } from './types'
import { and, asc, count, eq, inArray, sql, type SQL } from 'drizzle-orm'

/**
 * Builds SQL filter clauses for music list queries.
 *
 * @param filterParams - Normalized filter values excluding `page` / `limit`
 * @returns Array of Drizzle `SQL` fragments combined with `AND`
 *
 * @remarks
 * | Filter | Column | Behavior |
 * |--------|--------|----------|
 * | `type` | `music.type` | equality (`OP`, `ED`, `UNK`) |
 * | `query` | `music.title` | normalized `LIKE` (spaces stripped, lowercased, wildcards escaped); a term with nothing searchable left matches nothing |
 * | `artistIds` | `music_artist.artist_id` | `IN` subquery; `[]` matches nothing |
 * | parental floor | `anime_music` → `anime.rating` | always on: excludes themes whose anime are all adult |
 *
 * @see {@link mapMusicListFilters}
 * @see {@link musicListRepository.getMusicList}
 */
export const buildMusicListFilters = ({
  type,
  query,
  artistIds,
}: MusicListFilterParams): SQL[] => {
  // Parental floor: themes exclusive to adult anime are never listed.
  const filters: SQL[] = [safeMusicFilter()]

  if (artistIds) {
    filters.push(
      artistIds.length
        ? inArray(
            music.id,
            db
              .select({ id: musicArtist.musicId })
              .from(musicArtist)
              .where(inArray(musicArtist.artistId, artistIds))
          )
        : sql`false`
    )
  }

  if (type) {
    filters.push(eq(music.type, type))
  }

  if (query?.trim()) {
    const normalizedQuery = normalizeString({
      string: query,
      removeSpaces: true,
      separator: '',
      toLowerCase: true,
    })

    // Nothing searchable is left (e.g. `!!!`): match nothing instead of the
    // `%%` pattern that would match every row.
    if (!normalizedQuery) {
      filters.push(sql`false`)
      return filters
    }

    const queryPattern = `%${escapeLikePattern(normalizedQuery)}%`
    const normalizedTitle = sql`REPLACE(LOWER(COALESCE(${music.title}, '')), ' ', '')`

    // A theme also matches by the title of any (non-adult) anime it belongs to.
    const themesOfMatchingAnime = db
      .select({ id: animeMusic.musicId })
      .from(animeMusic)
      .where(sql`${animeMusic.animeId} IN ${safeAnimeIdsByTitle(query.trim())}`)

    filters.push(
      sql`(${normalizedTitle} LIKE ${queryPattern} OR ${inArray(music.id, themesOfMatchingAnime)})`
    )
  }

  return filters
}

/**
 * Repository for querying filtered and paginated music lists.
 *
 * @remarks
 * **Table:** `music`
 *
 * **SQL:** `SELECT *` with `LIMIT` / `OFFSET`; count uses `count()`.
 *
 * @see {@link musicListService}
 * @see {@link mapMusicListToCards}
 */
export const musicListRepository = {
  /**
   * Loads a paginated music list matching the provided filters.
   *
   * @param filters - {@link MusicListFilters} including `page`, `limit`, and facets
   * @returns {@link MusicDB} rows for the current page
   *
   * @throws {DbError} On database failure
   *
   * @example
   * ```typescript
   * const rows = await musicListRepository.getMusicList({
   *   page: 1, limit: 20, type: 'OP',
   * })
   * ```
   */
  async getMusicList({
    page,
    limit,
    ...filterParams
  }: MusicListFilters): Promise<MusicDB[]> {
    try {
      const whereConditions = buildMusicListFilters(filterParams)

      return await db
        .select()
        .from(music)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
        // Unique key: LIMIT/OFFSET pages must not shuffle between requests.
        .orderBy(asc(music.id))
        .limit(limit)
        .offset((page - 1) * limit)
    } catch (error) {
      throw dbError('getMusicList', { page, limit, ...filterParams }, error)
    }
  },

  /**
   * Counts music rows matching the provided filters.
   *
   * @param filterParams - Filters without pagination
   * @returns Total matching count (`0` when none)
   *
   * @throws {DbError} On database failure
   */
  async getMusicListCount(
    filterParams: MusicListFilterParams
  ): Promise<number> {
    try {
      const whereConditions = buildMusicListFilters(filterParams)

      const [result] = await db
        .select({ count: count() })
        .from(music)
        .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

      return result?.count ?? 0
    } catch (error) {
      throw dbError('getMusicListCount', filterParams, error)
    }
  },
}
