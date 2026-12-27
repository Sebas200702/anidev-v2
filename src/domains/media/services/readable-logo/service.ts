/**
 * Fetches the most readable title logo for a dark or a light surface.
 *
 * @module domains/media/services/readable-logo/service
 */
import { MEDIA_LANGUAGE_PREFERENCE, READABLE_LOGO } from '@media/constants'
// Deep import on purpose: the optimize-media barrel imports this unit back.
import {
  fetchCandidateHead,
  fetchFirstAvailable,
  type FetchedMedia,
  markAfterOutage,
} from '@media/utils/media-candidates'
import { measureLogoLightness } from '@media/utils/logo-lightness'
import type { MediaAsset } from '@media/types/media-types'

type Fetched = FetchedMedia

/** Lightness of a fetched logo; an unreadable or blank image counts as dark. */
const getLightnessScore = (fetched: Fetched) =>
  measureLogoLightness(fetched.buffer)
    .then((score) => score ?? 0)
    .catch(() => 0)

/**
 * Fetches the preferred logo, or a lighter variant when it is too dark.
 *
 * @remarks Fetches the first {@link READABLE_LOGO.maxCandidates} candidates
 * at once. The preferred (first live) one stays unless its lightness is under
 * `minLightness` and another variant is at least `minGain` lighter. When none
 * of them is live it falls back to the rest, in order; an outage (anything
 * but 403/404/410) is rethrown only when no candidate loads, like
 * {@link fetchFirstAvailable}.
 * @param candidates - Logo assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 */
export const fetchReadableLogo = async (
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<Fetched | undefined> => {
  const head = candidates.slice(0, READABLE_LOGO.maxCandidates)
  const { live, outage } = await fetchCandidateHead(head, fetchBuffer)
  if (live.length === 0) {
    const rest = candidates.slice(head.length)
    return fetchFirstAvailable(rest, fetchBuffer, outage)
  }

  const scores = await Promise.all(live.map(getLightnessScore))
  const [preferred] = scores
  const bestIndex = scores.indexOf(Math.max(...scores))
  const isLighter =
    preferred < READABLE_LOGO.minLightness &&
    scores[bestIndex] - preferred >= READABLE_LOGO.minGain
  return markAfterOutage(live[isLighter ? bestIndex : 0], outage)
}

/**
 * Fetches the first logo dark enough for a light surface, or the darkest of
 * the compared ones when none is.
 *
 * @param candidates - Logo assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 */
export const fetchLogoOnLight = async (
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
): Promise<Fetched | undefined> => {
  const { maxCandidates, maxLightness } = READABLE_LOGO.onLight
  // A darker logo is not worth a title in a language nobody asked for.
  const isKnown = ({ language }: MediaAsset) =>
    !language ||
    (MEDIA_LANGUAGE_PREFERENCE as readonly string[]).includes(language)
  const ordered = [
    ...candidates.filter(isKnown),
    ...candidates.filter((candidate) => !isKnown(candidate)),
  ]
  const known = candidates.filter(isKnown).length
  const head = ordered.slice(0, Math.min(maxCandidates, known || maxCandidates))
  const { live, outage } = await fetchCandidateHead(head, fetchBuffer)
  if (live.length === 0) {
    return fetchFirstAvailable(ordered.slice(head.length), fetchBuffer, outage)
  }
  // An image that cannot be measured or has no visible pixels is the last resort.
  const scores = await Promise.all(
    live.map(({ buffer }) =>
      measureLogoLightness(buffer)
        .then((score) => score ?? 1)
        .catch(() => 1)
    )
  )
  const firstDark = scores.findIndex((score) => score <= maxLightness)
  const chosen =
    firstDark >= 0 ? firstDark : scores.indexOf(Math.min(...scores))
  return markAfterOutage(live[chosen], outage)
}
