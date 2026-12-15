/**
 * Pure helpers for the detail-page openings & endings list.
 *
 * @module domains/anime/components/anime-music/helpers
 */
import type { AnimeFullDetails, AnimeMusic } from '@anime/types'
import type { SearchResultRow } from '@search/mappers/search-result-row'

const ARTIST_SEPARATOR = ' by '

const THEME_BADGE: Record<AnimeMusic['type'], string> = {
  opening: 'OP',
  ending: 'ED',
  unknown: 'UNK',
}

const toRow = ({
  order,
  title,
  type,
  episodes,
  artists,
  streams,
  audioUrl,
  coverUrl,
}: AnimeMusic): SearchResultRow => {
  const separatorIndex = title.indexOf(ARTIST_SEPARATOR)
  const hasTitleArtist = separatorIndex > 0
  const titleArtist = hasTitleArtist
    ? title.slice(separatorIndex + ARTIST_SEPARATOR.length)
    : undefined
  const range = episodes?.trim()
  const artistNames = artists.map(({ name }) => name).join(', ')
  const id = `anime-music-${type}-${order}`
  return {
    key: id,
    id,
    type: 'music',
    title: hasTitleArtist ? title.slice(0, separatorIndex) : title,
    subtitle: artistNames || titleArtist,
    meta: range ? `No. ${order} · Eps ${range}` : `No. ${order}`,
    badge: THEME_BADGE[type],
    imageUrl: coverUrl,
    thumb: 'square',
    audioUrl,
    streams: streams.map(({ provider, url }) => ({ provider, url })),
  }
}

/**
 * Builds the song rows for openings then endings, in the shape the music
 * search list renders.
 *
 * @param music - `{ openings, endings }` from the full DTO
 * @returns Rows badged `OP` / `ED`; linked artists name the row, else MAL's
 * `"Song" by Artist` title is split into song and artist
 */
export const buildMusicRows = ({
  openings,
  endings,
}: AnimeFullDetails['music']): SearchResultRow[] => [
  ...openings.map(toRow),
  ...endings.map(toRow),
]
