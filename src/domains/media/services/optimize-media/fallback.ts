/**
 * Stand-in artwork for a media slot that has none of its own.
 *
 * @module domains/media/services/optimize-media/fallback
 */
import { MEDIA_FALLBACKS } from '@media/constants'
import { episodeMediaRepository } from '@media/repositories/episode-media'
import { resolveMediaCandidates } from '@media/services/resolve-media'
import {
  MediaEntity,
  type MediaAsset,
  type SemanticMediaPath,
} from '@media/types/media-types'
import {
  fetchFirstAvailable,
  type FetchedMedia,
} from '@media/utils/media-candidates'
import { isMediaPlaceholderUrl } from '@utils/media-placeholder'
import { logger } from '@utils/logger-util'

/** Whether an asset is real artwork and not a placeholder. */
export const isArtwork = (
  { src }: MediaAsset,
  placeholderUrl: string
): boolean => src !== placeholderUrl && !isMediaPlaceholderUrl(src)

/** The anime or manga whose artwork a slot borrows. */
const findOwner = async ({ entityType, entityId }: SemanticMediaPath) => {
  if (entityType !== MediaEntity.EPISODE) return { entityType, entityId }
  const animeId = await episodeMediaRepository.findAnimeId(entityId)
  return animeId === undefined
    ? undefined
    : { entityType: MediaEntity.ANIME, entityId: animeId }
}

/**
 * The first stand-in of {@link MEDIA_FALLBACKS} that exists and loads.
 *
 * @remarks Best effort: any failure means no stand-in, never an error.
 * @param params - Slot without artwork of its own
 * @param placeholderUrl - Generic placeholder, never taken as artwork
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 */
export const fetchFallback = async (
  params: SemanticMediaPath,
  placeholderUrl: string,
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<FetchedMedia | undefined> => {
  const chain = MEDIA_FALLBACKS[`${params.entityType}:${params.mediaType}`]
  if (!chain) return undefined
  try {
    const owner = await findOwner(params)
    if (!owner) return undefined
    for (const fallback of chain) {
      const candidates = await resolveMediaCandidates({
        ...owner,
        ...fallback,
      })
      const fetched = await fetchFirstAvailable(
        candidates.filter((asset) => isArtwork(asset, placeholderUrl)),
        fetchBuffer
      ).catch(() => undefined)
      if (fetched) return fetched
    }
  } catch (error) {
    logger.warn({ err: error, params }, 'media fallback unavailable')
  }
  return undefined
}
