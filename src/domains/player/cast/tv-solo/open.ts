/**
 * Finds how to play a queued item, with the API the page uses.
 *
 * @module domains/player/cast/tv-solo/open
 */
import type { TvQueue, TvQueueItem } from '@player/cast/protocol'
import { buildReceiverMedia } from '@player/cast/receiver'
import type { ReceiverMedia } from '@player/cast/types'
import { getMusicCastFormat } from '@player/engines/audio/cast-format'
import type { CastTarget } from '@player/types'
import { buildMusicSourceUrl } from '@player/utils/music-source'
import { openEpisode } from './episode'
import type { Opener, OpenOptions } from './types'

const openSong: Opener = async (item) => {
  if (item.media.kind !== 'music') return []
  const { musicId, version, resolution, isVideo, animeTitle } = item.media
  const targetOf = (mode: 'audio' | 'video'): CastTarget => {
    const url = buildMusicSourceUrl({ musicId, mode, version, resolution })
    const { title, subtitle, artworkUrl } = item
    return {
      url,
      format: getMusicCastFormat(url, mode === 'audio'),
      title,
      subtitle,
      artworkUrl,
      metadata: {
        kind: 'music',
        title,
        artist: subtitle,
        album: animeTitle,
        images: artworkUrl ? [artworkUrl] : [],
      },
      position: 0,
    }
  }
  // Some songs have no video.
  return isVideo ? [targetOf('video'), targetOf('audio')] : [targetOf('audio')]
}

/** @returns Every source worth trying, the best first. */
export const openTvItem = async (
  item: TvQueueItem,
  queue: TvQueue,
  options: OpenOptions
): Promise<ReceiverMedia[]> => {
  const open = item.media.kind === 'episode' ? openEpisode : openSong
  const targets = await open(item, queue, options)
  return targets.flatMap(
    (target) => buildReceiverMedia(target, options.origin) ?? []
  )
}
