/**
 * Music audio/video assets: stored files first, else the sources the music
 * service resolves on demand.
 *
 * @module domains/media/services/resolve-media-assets/music-sources
 * @remarks A track whose files were never stored (only `GET
 * /api/music/:id/sources` resolves them through the scraper) would otherwise
 * be a 404 on `/media/music/:id/audio|video`. The music service keeps its
 * own short failure marker, so a miss here does not hammer the scraper.
 */
import { musicMediaRepository } from '@media/repositories/music-media'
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

/** Stored files of a track, or its on-demand sources when none are stored. */
export const resolveMusicFiles = async (
  query: MusicFileQuery
): Promise<MediaAsset[]> => {
  const stored = await musicMediaRepository.getMediaByEntityAndType(query)
  if (stored.length > 0) return stored
  if (query.mediaType !== 'audio' && query.mediaType !== 'video') return stored
  return fromLiveSources(query)
}
