/**
 * Loads what the song details page shows.
 *
 * @module domains/music/utils/load-song-details/util
 */
import type { AnimeEntityBlock } from '@anime/mappers/episode-page-blocks'
import { mapAnimeEntityBlock } from '@anime/mappers/episode-page-blocks'
import { animeService } from '@anime/services/anime'
import { animeFullService } from '@anime/services/anime-full'
import type { MusicDetails } from '@music/types'
import { loadSongRelations } from '@music/utils/load-song-page'
import type { SongRelations } from '@music/utils/load-song-page'

/** Other songs of the artist the details page lists. */
export const SONG_DETAILS_ARTIST_SONGS = 9

/** The song's relations plus the horizontal card of its anime. */
export interface SongDetailsData extends SongRelations {
  animeEntity?: AnimeEntityBlock
}

/**
 * Relations of a song and the full record of its anime.
 *
 * @remarks Both anime lookups are optional: a failure drops the card's
 * meta (full record) or the whole card (light record), never the page.
 */
export const loadSongDetails = async (
  musicId: number,
  details: MusicDetails
): Promise<SongDetailsData> => {
  const relations = await loadSongRelations(
    musicId,
    details,
    SONG_DETAILS_ARTIST_SONGS
  )
  const malId = relations.anime?.malId
  if (malId === undefined) return relations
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
  return light
    ? { ...relations, animeEntity: mapAnimeEntityBlock(light, full) }
    : relations
}
