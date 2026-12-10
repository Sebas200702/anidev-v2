/**
 * Pure grouping helpers for the music-list service.
 *
 * @module domains/music/services/music-list/helpers
 * @remarks Each helper turns one page-wide batch query into a record keyed by
 * music ID, ready for {@link mapMusicListToCards}.
 */
import type { MusicFirstAnimeDB } from '@music/repositories/anime-music'
import type { MusicCardAnime } from '@music/types/music-card-types'
import type { MusicArtistDB } from '@music/types/music-db-types'

export { groupStreamsByMusicId } from '@music/services/anime-music/helpers'

/**
 * Groups artist rows by parent music ID for card mapping.
 *
 * @param artists - Rows from `findArtistsByMusicIds` for the page
 * @returns Artists keyed by music ID, in row order
 */
export const groupArtistsByMusicId = (
  artists: Array<MusicArtistDB & { musicId: number }>
): Record<number, MusicArtistDB[]> => {
  return artists.reduce<Record<number, MusicArtistDB[]>>((acc, row) => {
    const { musicId, ...artist } = row
    if (!acc[musicId]) {
      acc[musicId] = []
    }
    acc[musicId].push(artist)
    return acc
  }, {})
}

/**
 * Indexes the first anime of each theme by music ID.
 *
 * @param rows - Rows from `findFirstAnimeByMusicIds` (one per music ID)
 * @returns Anime context keyed by music ID (unlinked themes are absent)
 */
export const groupAnimeByMusicId = (
  rows: MusicFirstAnimeDB[]
): Record<number, MusicCardAnime> => {
  return Object.fromEntries(
    rows.map(({ musicId, malId, title }) => [musicId, { malId, title }])
  )
}
