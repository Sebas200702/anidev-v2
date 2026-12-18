/**
 * Maps database music rows into card payloads for list views.
 *
 * @module domains/music/mappers/music-card/mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import type { MusicCard } from '@music/types/music-card-types'
import type { MapMusicCardInput, MapMusicListToCardsInput } from './types'

/**
 * Maps a single music database row into a {@link MusicCard}.
 *
 * @param input - Music row plus linked artists, store links and anime
 * @returns Compact card with type labels, artist credits, media URLs, store
 * links and the anime context of the theme
 *
 * @remarks
 * - `type` / `typeCode` normalize DB codes (`OP`, `ED`, `UNK`)
 * - Missing titles default to `'Unknown Title'`
 * - `coverUrl` / `audioUrl` are the same `/media/music/{id}/…` URLs the anime
 *   theme rows use (cover at {@link MUSIC_COVER_WIDTH}px)
 * - `duration` is the track length in seconds (`null` when unknown); with
 *   `audioUrl` it lets the card preview its own audio without any request
 * - `streams` defaults to `[]` and `anime` to `null`
 *
 * @see {@link musicCardSchema}
 */
export const mapMusicCard = ({
  music,
  artists,
  streams = [],
  anime = null,
}: MapMusicCardInput): MusicCard => {
  const typeCode: MusicCard['typeCode'] =
    music.type === 'OP' || music.type === 'ED' || music.type === 'UNK'
      ? music.type
      : 'UNK'

  let type: MusicCard['type'] = 'unknown'
  if (typeCode === 'OP') type = 'opening'
  else if (typeCode === 'ED') type = 'ending'

  return {
    id: music.id,
    title: music.title ?? 'Unknown Title',
    type,
    typeCode,
    artists: artists.map((a) => ({
      id: a.id,
      name: a.name ?? 'Unknown Artist',
      malId: a.malId ?? null,
    })),
    coverUrl: buildMediaUrl({
      entity: 'music',
      type: 'cover',
      entity_id: music.id,
      width: MUSIC_COVER_WIDTH,
    }),
    audioUrl: buildMediaUrl({
      entity: 'music',
      type: 'audio',
      entity_id: music.id,
    }),
    duration: music.duration ?? null,
    streams,
    anime,
    isPlayable: music.isPlayable ?? true,
  }
}

/**
 * Maps a collection of music rows into card payloads.
 *
 * @param input - Music rows for one list page plus artists, store links and
 * anime grouped by music ID
 * @returns {@link MusicCard}[] in repository order
 *
 * @see {@link musicListService}
 */
export const mapMusicListToCards = ({
  musicList,
  artistsByMusicId,
  streamsByMusicId = {},
  animeByMusicId = {},
}: MapMusicListToCardsInput): MusicCard[] => {
  return musicList.map((music) =>
    mapMusicCard({
      music,
      artists: artistsByMusicId[music.id] ?? [],
      streams: streamsByMusicId[music.id] ?? [],
      anime: animeByMusicId[music.id] ?? null,
    })
  )
}
