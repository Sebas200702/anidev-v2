/**
 * Remembers which title logo variant the readable pick chose.
 *
 * @module domains/media/services/readable-logo/pick-cache
 * @remarks
 * The pick fetches and measures up to {@link READABLE_LOGO.maxCandidates}
 * upstream logos, the slowest step of a title logo cache miss. Responsive
 * images request one optimized copy per width, so without this every new
 * width would repeat it; with it only the first one does and the rest fetch
 * the chosen logo alone.
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
// Deep import on purpose: the optimize-media barrel imports this unit back.
import { fetchFirstAvailable } from '@media/services/optimize-media/helpers'
import type { MediaAsset } from '@media/types/media-types'
import { fetchReadableLogo } from './service'

type CachedPick = { src: string }

/**
 * {@link fetchReadableLogo} with its pick cached under `key`.
 *
 * @remarks A remembered pick is fetched first (falling back to the other
 * candidates in order when it is gone upstream); a pick that is no longer a
 * candidate is measured again.
 * @param key - Cache key of the logo slot (entity, id and source filter)
 * @param candidates - Logo assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 */
export const fetchReadableLogoCached = async (
  key: string,
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
) => {
  const cached = await cacheGet<CachedPick>(key)
  const picked = candidates.find(({ src }) => src === cached?.src)
  if (picked) {
    const rest = candidates.filter((candidate) => candidate !== picked)
    return fetchFirstAvailable([picked, ...rest], fetchBuffer)
  }

  const fetched = await fetchReadableLogo(candidates, fetchBuffer)
  if (fetched) {
    await cacheSet<CachedPick>(
      key,
      { src: fetched.asset.src },
      { ttlSeconds: CacheTtl.VeryLong }
    )
  }
  return fetched
}
