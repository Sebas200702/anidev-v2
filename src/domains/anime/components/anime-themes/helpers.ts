/**
 * Pure helpers for the detail-page openings & endings list.
 *
 * @module domains/anime/components/anime-themes/helpers
 */
import { THEMES_VISIBLE_LIMIT } from './constants'
import type { AnimeFullDetails, AnimeMusic } from '@anime/types'
import type { ThemeRow } from './types'

const ARTIST_SEPARATOR = ' by '

const THEME_PREFIX: Record<AnimeMusic['type'], string> = {
  opening: 'OP',
  ending: 'ED',
}

const toRow = ({ order, title, type, episodes, url }: AnimeMusic): ThemeRow => {
  const separatorIndex = title.indexOf(ARTIST_SEPARATOR)
  const hasArtist = separatorIndex > 0
  const range = episodes?.trim()
  return {
    label: `${THEME_PREFIX[type]} ${order}`,
    song: hasArtist ? title.slice(0, separatorIndex) : title,
    artist: hasArtist
      ? title.slice(separatorIndex + ARTIST_SEPARATOR.length)
      : undefined,
    episodes: range ? `Eps ${range}` : undefined,
    url,
  }
}

/**
 * Builds the display rows for openings then endings.
 *
 * @param music - `{ openings, endings }` from the full DTO
 * @returns Rows labelled `OP n` / `ED n`; MAL's `"Song" by Artist` titles are
 * split into song and artist
 */
export const buildThemeRows = ({
  openings,
  endings,
}: AnimeFullDetails['music']): ThemeRow[] => [
  ...openings.map(toRow),
  ...endings.map(toRow),
]

/**
 * Splits the rows into the always-visible head and the collapsed rest.
 *
 * @param rows - Display rows from {@link buildThemeRows}
 * @returns `visible` (first {@link THEMES_VISIBLE_LIMIT}) and `hidden`
 */
export const partitionThemeRows = (rows: ThemeRow[]) => ({
  visible: rows.slice(0, THEMES_VISIBLE_LIMIT),
  hidden: rows.slice(THEMES_VISIBLE_LIMIT),
})
