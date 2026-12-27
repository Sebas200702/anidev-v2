/**
 * Serves the highest-resolution background variant.
 *
 * @module domains/media/services/largest-backdrop/service
 */
import { sharp } from '@media/utils/sharp'
import { LARGEST_BACKDROP } from '@media/constants'
import { fetchWithCachedPick } from '@media/services/cached-pick'
// Deep import on purpose: the optimize-media barrel imports this unit back.
import {
  fetchCandidateHead,
  fetchFirstAvailable,
  type FetchedMedia,
  markAfterOutage,
} from '@media/utils/media-candidates'
import type { MediaAsset } from '@media/types/media-types'

type FetchBuffer = (src: string) => Promise<Buffer>

/** Pixel count of an image, `0` when it cannot be read. */
const pixelsOf = async (buffer: Buffer): Promise<number> => {
  try {
    const { width = 0, height = 0 } = await sharp(buffer).metadata()
    return width * height
  } catch {
    return 0
  }
}

/**
 * Fetches the highest-resolution background among the candidates.
 *
 * @remarks A variant on one of TVDB's full HD paths
 * ({@link LARGEST_BACKDROP.fullHdPath}) is taken without fetching the rest.
 * Otherwise the first {@link LARGEST_BACKDROP.maxCandidates} variants are
 * fetched at once and the largest served (the first wins ties). When all of
 * them are gone upstream, the remaining candidates are tried in order.
 * @param candidates - Background assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 * @throws The first upstream outage when no variant could be fetched
 */
export const fetchLargestBackdrop = async (
  candidates: MediaAsset[],
  fetchBuffer: FetchBuffer
): Promise<FetchedMedia | undefined> => {
  const fullHd = candidates.find(({ src }) =>
    LARGEST_BACKDROP.fullHdPath.test(src)
  )
  if (fullHd) {
    const rest = candidates.filter((candidate) => candidate !== fullHd)
    return fetchFirstAvailable([fullHd, ...rest], fetchBuffer)
  }

  const head = candidates.slice(0, LARGEST_BACKDROP.maxCandidates)
  const { live, outage } = await fetchCandidateHead(head, fetchBuffer)
  if (live.length === 0) {
    const rest = candidates.slice(head.length)
    return fetchFirstAvailable(rest, fetchBuffer, outage)
  }

  const sizes = await Promise.all(live.map(({ buffer }) => pixelsOf(buffer)))
  return markAfterOutage(live[sizes.indexOf(Math.max(...sizes))], outage)
}

/**
 * {@link fetchLargestBackdrop} with its pick cached under `key`.
 *
 * @param key - Cache key of the background slot (entity, id and source filter)
 * @param candidates - Background assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 * @see {@link fetchWithCachedPick}
 */
export const fetchLargestBackdropCached = (
  key: string,
  candidates: MediaAsset[],
  fetchBuffer: FetchBuffer
) => fetchWithCachedPick(key, candidates, fetchBuffer, fetchLargestBackdrop)
