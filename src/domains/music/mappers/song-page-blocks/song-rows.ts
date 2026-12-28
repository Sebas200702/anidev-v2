/**
 * Song cards of the song page: the anime's themes and the artist's songs.
 *
 * @module domains/music/mappers/song-page-blocks/song-rows
 */
import { buildMusicRows } from '@anime/components/anime-music/helpers'
import { mapMusicListToAnimeMusic } from '@anime/mappers/anime-music'
import type { MusicCard } from '@music/types'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import {
  mapSearchResultRows,
  type SearchResultRow,
} from '@search/mappers/search-result-row'
import type { OrderPathEntry } from '@components/order-path'
import { ARTIST_SONG_LIMIT } from './constants'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/**
 * The anime detail page's theme rows, worded for the path.
 *
 * @param themes - Already in path order
 * @param entries - The path entry of each theme, same order
 */
export const buildThemeRows = (
  themes: readonly AnimeThemeWithCredits[],
  entries: readonly OrderPathEntry[],
  locale?: Locale
): SearchResultRow[] =>
  buildMusicRows(
    { openings: mapMusicListToAnimeMusic([...themes]), endings: [] },
    locale
  ).map((row, index) => {
    const entry = entries[index]
    const meta = entry?.isCurrent
      ? `${translator(locale)('Now playing')} · ${entry.meta}`
      : entry?.meta
    return {
      ...row,
      title: entry?.title ?? row.title,
      href: entry?.href ?? row.href,
      meta: meta ?? row.meta,
    }
  })

/** Other songs of the artist as song cards, without the one playing. */
export const buildArtistRows = (
  musicId: number,
  songs: readonly MusicCard[]
): SearchResultRow[] => {
  const list = songs
    .filter(({ id }) => id !== musicId)
    .slice(0, ARTIST_SONG_LIMIT)
  return mapSearchResultRows({ type: 'music', list, total: list.length })
}
