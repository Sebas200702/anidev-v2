/**
 * Remembers which variant a media pick chose.
 *
 * @module domains/media/services/cached-pick/service
 * @remarks
 * Picks such as the readable title logo or the largest background fetch and
 * measure several upstream variants, the slowest step of a cache miss.
 * Responsive images request one optimized copy per width, so without this
 * every new width would repeat it; with it only the first one does and the
 * rest fetch the chosen variant alone.
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
// Deep import on purpose: the optimize-media barrel imports this unit back.
import {
  fetchFirstAvailable,
  type FetchedMedia,
} from '@media/utils/media-candidates'
import type { MediaAsset } from '@media/types/media-types'

type CachedPick = { src: string }

/** Fetch stage, injected for the pipeline. */
type FetchBuffer = (src: string) => Promise<Buffer>

/**
 * Runs `pick` with its choice cached under `key`.
 *
 * @remarks A remembered pick is fetched first (falling back to the other
 * candidates in order when it is gone upstream); a pick that is no longer a
 * candidate is made again.
 * @param key - Cache key of the media slot (entity, id and source filter)
 * @param candidates - Assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @param pick - Chooses and fetches one candidate
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 */
export const fetchWithCachedPick = async (
  key: string,
  candidates: MediaAsset[],
  fetchBuffer: FetchBuffer,
  pick: (
    candidates: MediaAsset[],
    fetchBuffer: FetchBuffer
  ) => Promise<FetchedMedia | undefined>
): Promise<FetchedMedia | undefined> => {
  const cached = await cacheGet<CachedPick>(key)
  const picked = candidates.find(({ src }) => src === cached?.src)
  if (picked) {
    const rest = candidates.filter((candidate) => candidate !== picked)
    return fetchFirstAvailable([picked, ...rest], fetchBuffer)
  }

  const fetched = await pick(candidates, fetchBuffer)
  if (fetched && !fetched.isAfterOutage) {
    await cacheSet<CachedPick>(
      key,
      { src: fetched.asset.src },
      { ttlSeconds: CacheTtl.VeryLong }
    )
  }
  return fetched
}
