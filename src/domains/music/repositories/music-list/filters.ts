/**
 * SQL filter builders for paginated music list queries.
 *
 * @module domains/music/repositories/music-list/filters
 */
import { db } from '@db/client'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { musicStream } from '@db/schemas/music-stream'
import { safeAnimeIdsByTitle } from '@anime/repositories/anime-title-match'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { playableTrackFilter } from '@music/repositories/system-playlist-tracks'
import { themeInYearsSql } from '@music/repositories/theme-year'
import { compactFoldedContainsSql } from '@lib/db/text-rank'
import { eq, inArray, sql, type SQL } from 'drizzle-orm'
import type { MusicListFilterParams } from './types'

/**
 * Whether the theme title contains `query`, ignoring case, accents,
 * punctuation and spaces: both sides are folded (`search_fold()`), so
 * `rezero` and `Re: Zero` both find `Re:Zero`.
 *
 * @param query - Raw search term
 * @returns The condition, or `undefined` when nothing searchable is left
 *   (e.g. `!!!`)
 */
export const musicTitleMatchSql = (query: string): SQL | undefined =>
  compactFoldedContainsSql(music.title, query)

/**
 * Ids of the themes with a store link on any of `providers`.
 *
 * @param providers - Non-empty `music_stream.provider` slugs
 */
export const musicIdsOnProvidersSql = (providers: readonly string[]) =>
  db
    .select({ id: musicStream.musicId })
    .from(musicStream)
    .where(inArray(musicStream.provider, [...providers]))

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
 * | `query` | `music.title` | folded `LIKE` on both sides (`search_fold()`, spaces stripped, wildcards escaped), or the title of a (non-adult) anime of the theme; a term with nothing searchable left matches nothing |
 * | `artistIds` | `music_artist.artist_id` | `IN` subquery; `[]` matches nothing |
 * | `year` | `anime_music` → `anime.year` | `IN` subquery; themes without a dated anime never match |
 * | `yearFrom` / `yearTo` | `anime_music` → `anime.year` | inclusive, either end open; all year bounds hold for one anime |
 * | `provider` | `music_stream.provider` | `IN` subquery: a link on **any** given store; `[]` is ignored |
 * | parental floor | `anime_music` → `anime.rating` | always on: excludes themes whose anime are all adult |
 * | playable floor | `music_version` | `EXISTS`, unless scoped to `artistIds`: search and shelves list only songs that can play; the artist page keeps every song |
 *
 * @see {@link mapMusicListFilters}
 * @see {@link musicListRepository.getMusicList}
 */
export const buildMusicListFilters = ({
  type,
  query,
  artistIds,
  year,
  yearFrom,
  yearTo,
  provider,
}: MusicListFilterParams): SQL[] => {
  // Parental floor: themes exclusive to adult anime are never listed.
  const filters: SQL[] = [safeMusicFilter()]

  // Playable floor (a song plays only with a theme version), except on the
  // artist page (`artistIds`), which lists every song, marked if unplayable.
  if (!artistIds) filters.push(playableTrackFilter())
  else {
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

  const inYears = themeInYearsSql({ year, yearFrom, yearTo })
  if (inYears) filters.push(inYears)

  if (provider?.length) {
    filters.push(inArray(music.id, musicIdsOnProvidersSql(provider)))
  }

  if (query?.trim()) {
    const titleMatch = musicTitleMatchSql(query)
    // Nothing searchable is left: match nothing instead of the `%%` pattern
    // that would match every row.
    if (!titleMatch) {
      filters.push(sql`false`)
      return filters
    }

    // A theme also matches by the title of any (non-adult) anime it belongs
    // to. One id UNION keeps each branch on its own index (the title
    // expression index, the anime trigram indexes); an OR scanned every theme.
    filters.push(sql`${music.id} IN (
      SELECT ${music.id} FROM ${music} WHERE ${titleMatch}
      UNION
      SELECT ${animeMusic.musicId} FROM ${animeMusic}
      WHERE ${animeMusic.animeId} IN ${safeAnimeIdsByTitle(query.trim())}
    )`)
  }

  return filters
}
