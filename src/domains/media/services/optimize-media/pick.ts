/**
 * Chooses how the pipeline fetches a media slot's candidates.
 *
 * @module domains/media/services/optimize-media/pick
 */
import { LARGEST_BACKDROP, READABLE_LOGO } from '@media/constants'
import { fetchLargestBackdropCached } from '@media/services/largest-backdrop'
import {
  fetchLogoOnLightCached,
  fetchReadableLogoCached,
} from '@media/services/readable-logo'
import type { MediaAsset, SemanticMediaPath } from '@media/types/media-types'
import type { OptimizeOptions } from '@media/utils/image/optimize-util'
import {
  fetchFirstAvailable,
  type FetchedMedia,
  largestBackdropKey,
  readableLogoKey,
} from '@media/utils/media-candidates'

/**
 * Fetches a slot's media: the preferred title logo (index 1) through the
 * readable pick, the preferred background through the largest-variant pick,
 * anything else as the first live candidate.
 *
 * @param params - Parsed media path
 * @param options - Source filter and surface of the request
 * @param candidates - Assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 */
export const fetchPreferred = (
  params: SemanticMediaPath,
  { source, surface }: Pick<OptimizeOptions, 'source' | 'surface'>,
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<FetchedMedia | undefined> => {
  if ((params.mediaId ?? 1) > 1) {
    return fetchFirstAvailable(candidates, fetchBuffer)
  }
  if (params.mediaType === READABLE_LOGO.mediaType) {
    const key = readableLogoKey(params, source)
    return surface
      ? fetchLogoOnLightCached(`${key}:on-light`, candidates, fetchBuffer)
      : fetchReadableLogoCached(key, candidates, fetchBuffer)
  }
  if (params.mediaType === LARGEST_BACKDROP.mediaType) {
    const key = largestBackdropKey(params, source)
    return fetchLargestBackdropCached(key, candidates, fetchBuffer)
  }
  return fetchFirstAvailable(candidates, fetchBuffer)
}
