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
import { toPictureTag } from '@media/utils/picture-tag'

/** A pick is made again once the stored pictures change. */
const withAsset = (key: string, asset?: string): string =>
  asset ? `${key}:${asset}` : key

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
  {
    source,
    surface,
    asset,
  }: Pick<OptimizeOptions, 'source' | 'surface' | 'asset'>,
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<FetchedMedia | undefined> => {
  if ((params.mediaId ?? 1) > 1) {
    return fetchFirstAvailable(candidates, fetchBuffer)
  }
  if (params.mediaType === READABLE_LOGO.mediaType) {
    const key = withAsset(readableLogoKey(params, source), asset)
    return surface
      ? fetchLogoOnLightCached(`${key}:on-light`, candidates, fetchBuffer)
      : fetchReadableLogoCached(key, candidates, fetchBuffer)
  }
  if (params.mediaType === LARGEST_BACKDROP.mediaType) {
    const key = withAsset(largestBackdropKey(params, source), asset)
    return fetchLargestBackdropCached(key, candidates, fetchBuffer)
  }
  return fetchFirstAvailable(candidates, fetchBuffer)
}

/**
 * The slot's own picture: the one the URL names, else the preferred one.
 *
 * @returns The fetched picture; `isSubstitute` when it is not the named one
 * (the named one could not be fetched)
 */
export const fetchOwn = async (
  params: SemanticMediaPath,
  options: Pick<OptimizeOptions, 'source' | 'surface' | 'asset' | 'pin'>,
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<{ own?: FetchedMedia; isSubstitute: boolean }> => {
  const { pin } = options
  if (!pin) {
    const own = await fetchPreferred(params, options, candidates, fetchBuffer)
    return { own, isSubstitute: false }
  }
  const isNamed = ({ src }: MediaAsset) => toPictureTag(src) === pin
  const own = await fetchFirstAvailable(
    candidates.toSorted((a, b) => Number(isNamed(b)) - Number(isNamed(a))),
    fetchBuffer
  )
  return { own, isSubstitute: !!own && !isNamed(own.asset) }
}
