/**
 * Builds the queue item of a song from its record.
 *
 * @module domains/music/utils/song-item/util
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MusicDetails } from '@music/types'
import { createMusicItem } from '@player/utils/music-item'

interface SongItemInput {
  musicId: number
  details: Pick<MusicDetails, 'title' | 'artist' | 'typeCode'>
  coverUrl: string
  /** The song's first anime, for the karaoke's backdrop. */
  anime?: { malId: number; title: string }
}

export const createSongItem = ({
  musicId,
  details,
  coverUrl,
  anime,
}: SongItemInput) =>
  createMusicItem({
    audioUrl: buildMediaUrl({
      entity: 'music',
      type: 'audio',
      entity_id: musicId,
    }),
    title: details.title,
    artist: details.artist.map(({ name }) => name).join(', ') || undefined,
    artworkUrl: coverUrl,
    animeId: anime?.malId,
    animeTitle: anime?.title,
    themeLabel: details.typeCode === 'UNK' ? undefined : details.typeCode,
  })
