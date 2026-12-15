/**
 * Loads what the song details page shows.
 *
 * @module domains/music/utils/load-song-details/util
 * @remarks Two serial stages: the first-anime lookup, the artist record and
 * the artist's song links start together; the anime's themes and its light
 * and full records then load together (see `loadSongRelations`).
 */
import type { AnimeEntityBlock } from '@anime/mappers/episode-page-blocks'
import { mapAnimeEntityBlock } from '@anime/mappers/episode-page-blocks'
import { animeService } from '@anime/services/anime'
import { animeFullService } from '@anime/services/anime-full'
import { artistDetailService } from '@music/services/artist-detail'
import type { MusicDetails } from '@music/types'
import { loadSongRelations } from '@music/utils/load-song-page'
import type { SongRelations } from '@music/utils/load-song-page'

/** Other songs of the artist the details page lists. */
export const SONG_DETAILS_ARTIST_SONGS = 9

/** The song's relations plus the horizontal card of its anime. */
export interface SongDetailsData extends SongRelations<AnimeEntityBlock> {
  animeEntity?: AnimeEntityBlock
}

/** The anime's horizontal card: light record (required) and full record. */
const loadAnimeEntity = async (
  malId: number
): Promise<AnimeEntityBlock | undefined> => {
  const [light, full] = await Promise.all([
    animeService
      .getAnimeDetails(malId)
      .then(({ value }) => value)
      .catch(() => null),
    animeFullService
      .getAnimeFullByMalId(malId)
      .then(({ value }) => value)
      .catch(() => null),
  ])
  return light ? mapAnimeEntityBlock(light, full) : undefined
}

/** Relations of a song and its anime's card, in two stages. */
export const loadSongDetails = async (
  musicId: number,
  details: MusicDetails
): Promise<SongDetailsData> => {
  const relations = await loadSongRelations(musicId, details, {
    // List-only: the page shows ids, titles and covers, no card metadata.
    loadSongs: (artistId) =>
      artistDetailService
        .getSongLinks(artistId, SONG_DETAILS_ARTIST_SONGS)
        .then(({ value }) => value),
    withAnime: async (malId) => {
      const entity = await loadAnimeEntity(malId)
      if (!entity) throw new Error('No anime record')
      return entity
    },
  })
  return { ...relations, animeEntity: relations.animeExtra }
}
