/**
 * Fetches the most readable title logo for a dark surface.
 *
 * @module domains/media/services/readable-logo/service
 */
import { READABLE_LOGO } from '@media/constants'
// Deep import on purpose: the optimize-media barrel imports this unit back.
import {
  fetchFirstAvailable,
  isMissingUpstreamMedia,
} from '@media/services/optimize-media/helpers'
import { measureLogoLightness } from '@media/utils/logo-lightness'
import type { MediaAsset } from '@media/types/media-types'

type Fetched = { asset: MediaAsset; buffer: Buffer }

/** Lightness of a fetched logo; an unreadable image counts as dark. */
const getLightnessScore = (fetched: Fetched) =>
  measureLogoLightness(fetched.buffer).catch(() => 0)

/**
 * Fetches the preferred logo, or a lighter variant when it is too dark.
 *
 * @remarks Fetches the first {@link READABLE_LOGO.maxCandidates} candidates
 * at once. The preferred (first live) one stays unless its lightness is under
 * `minLightness` and another variant is at least `minGain` lighter. When none
 * of them is live it falls back to the rest, in order; an outage (anything
 * but 403/404/410) is rethrown like {@link fetchFirstAvailable} does.
 * @param candidates - Logo assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 */
export const fetchReadableLogo = async (
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<Fetched | undefined> => {
  const head = candidates.slice(0, READABLE_LOGO.maxCandidates)
  const settled = await Promise.allSettled(
    head.map(async (asset) => ({ asset, buffer: await fetchBuffer(asset.src) }))
  )
  const outage = settled.find(
    (result) =>
      result.status === 'rejected' && !isMissingUpstreamMedia(result.reason)
  )
  const live = settled.flatMap((result) =>
    result.status === 'fulfilled' ? [result.value] : []
  )
  if (live.length === 0) {
    if (outage?.status === 'rejected') throw outage.reason
    return fetchFirstAvailable(candidates.slice(head.length), fetchBuffer)
  }

  const scores = await Promise.all(live.map(getLightnessScore))
  const [preferred] = scores
  if (preferred >= READABLE_LOGO.minLightness) return live[0]
  const bestIndex = scores.indexOf(Math.max(...scores))
  return scores[bestIndex] - preferred >= READABLE_LOGO.minGain
    ? live[bestIndex]
    : live[0]
}
