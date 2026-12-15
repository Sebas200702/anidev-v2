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
import { playableTrackFilter } from '../system-playlist-tracks/playable'
import { containsLike } from '@shared/utils/string'
import { normalizeString } from '@utils/string/normalize-string-util'
import { eq, gte, inArray, lt, sql, type SQL } from 'drizzle-orm'
import type { MusicListFilterParams } from './types'

/**
 * Whether the theme title contains `query`, ignoring case and spaces.
 *
 * @param query - Raw search term
 * @returns The condition, or `undefined` when nothing searchable is left
 *   (e.g. `!!!`)
 */
export const musicTitleMatchSql = (query: string): SQL | undefined => {
  const normalizedQuery = normalizeString({
    string: query,
    removeSpaces: true,
    separator: '',
    toLowerCase: true,
  })
  if (!normalizedQuery) return undefined

  const normalizedTitle = sql`REPLACE(LOWER(COALESCE(${music.title}, '')), ' ', '')`
  return sql`${normalizedTitle} LIKE ${containsLike(normalizedQuery)}`
}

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
 * Themes released in `year`, as a half-open `release_date` range rather than
 * `EXTRACT(year …)`, so the predicate stays sargable.
 */
const releaseYearSql = (year: number): SQL[] => releaseEraSql(year, year)

/**
 * Themes released between `from` and `to` (inclusive years, either open), as
 * a half-open `release_date` range.
 */
const releaseEraSql = (from?: number, to?: number): SQL[] => [
  ...(from ? [gte(music.releaseDate, `${from}-01-01`)] : []),
  ...(to ? [lt(music.releaseDate, `${to + 1}-01-01`)] : []),
]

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
 * | `query` | `music.title` | normalized `LIKE` (spaces stripped, lowercased, wildcards escaped), or the title of a (non-adult) anime of the theme; a term with nothing searchable left matches nothing |
 * | `artistIds` | `music_artist.artist_id` | `IN` subquery; `[]` matches nothing |
 * | `year` | `music.release_date` | `[year-01-01, year+1-01-01)` range; undated themes never match |
 * | `yearFrom` / `yearTo` | `music.release_date` | `[from-01-01, to+1-01-01)` era range, either end open |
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

  if (year != null) {
    filters.push(...releaseYearSql(year))
  }

  filters.push(...releaseEraSql(yearFrom, yearTo))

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
