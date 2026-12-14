/**
 * Music audio/video assets, from the sources the music service resolves on
 * demand.
 *
 * @module domains/media/services/resolve-media-assets/music-sources
 * @remarks Files are never stored: `/media/music/:id/audio|video` asks the
 * music service, which caches a resolve for a day and keeps a short failure
 * marker, so neither a hit nor a miss hammers the scraper.
 */
import type { MediaAsset } from '@media/types/media-types'
import { musicSourceService } from '@music/services/music-sources'

interface MusicFileQuery {
  mediaType: string
  musicId: number
  version?: string
  resolution?: string
}

/** Assets built from the on-demand sources, filtered like stored rows. */
const fromLiveSources = async ({
  mediaType,
  musicId,
  version,
  resolution,
}: MusicFileQuery): Promise<MediaAsset[]> => {
  const sources = await musicSourceService.getSources(musicId)
  const key = mediaType === 'video' ? 'videoUrl' : 'audioUrl'
  return sources.flatMap((source, index) => {
    const src = source[key]
    if (!src) return []
    if (version && String(source.version) !== String(version)) return []
    if (resolution && !(source.resolution ?? '').startsWith(resolution))
      return []
    return [{ id: index, mediaType, src, size: source.resolution ?? '' }]
  })
}

/** The audio or video files of a track; none for any other media type. */
export const resolveMusicFiles = async (
  query: MusicFileQuery
): Promise<MediaAsset[]> =>
  query.mediaType === 'audio' || query.mediaType === 'video'
    ? fromLiveSources(query)
    : []
