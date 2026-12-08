/**
 * Pure helpers for the detail-page openings & endings list.
 *
 * @module domains/anime/components/anime-themes/helpers
 */
import type { AnimeFullDetails, AnimeMusic } from '@anime/types'
import type { ThemeRow } from './types'

const ARTIST_SEPARATOR = ' by '

const THEME_PREFIX: Record<AnimeMusic['type'], string> = {
  opening: 'OP',
  ending: 'ED',
}

const toRow = ({
  order,
  title,
  type,
  episodes,
  url,
  artists = [],
  streams = [],
  audioUrl,
  coverUrl,
}: AnimeMusic): ThemeRow => {
  const separatorIndex = title.indexOf(ARTIST_SEPARATOR)
  const hasTitleArtist = separatorIndex > 0
  const titleArtist = hasTitleArtist
    ? title.slice(separatorIndex + ARTIST_SEPARATOR.length)
    : undefined
  const range = episodes?.trim()
  return {
    label: `${THEME_PREFIX[type]} ${order}`,
    song: hasTitleArtist ? title.slice(0, separatorIndex) : title,
    artist:
      artists.length > 0
        ? artists.map(({ name }) => name).join(', ')
        : titleArtist,
    artistImageUrl:
      artists.find(({ imageUrl }) => imageUrl)?.imageUrl ?? undefined,
    episodes: range ? `Eps ${range}` : undefined,
    url,
    streams,
    audioUrl,
    coverUrl,
  }
}

/**
 * Builds the display rows for openings then endings.
 *
 * @param music - `{ openings, endings }` from the full DTO
 * @returns Rows labelled `OP n` / `ED n`; linked artists name the row and
 * give the first available portrait, else MAL's `"Song" by Artist` title is
 * split into song and artist
 */
export const buildThemeRows = ({
  openings,
  endings,
}: AnimeFullDetails['music']): ThemeRow[] => [
  ...openings.map(toRow),
  ...endings.map(toRow),
]
