/**
 * Alternative qualities across sources (HLS quality case D).
 *
 * @module domains/streaming/services/streaming/util
 * @remarks
 * Several single-quality sources of the same audio and subtitle mode are NOT
 * merged into one master (segments and keyframes are not aligned). Each source
 * instead lists the others as alternative qualities; the client switches
 * source keeping `currentTime`. Only heights are exposed, never server names.
 */
import type { SourceFailureCounts } from '@streaming/cache/source-health'
import type { AlternativeQuality } from '@streaming/schemas'
import { rankSourcesByHealth } from '@streaming/services/source-health'
import {
  ALTERNATIVE_MAX_FAILURES,
  HEIGHT_LABEL_BARE,
  HEIGHT_LABEL_WITH_P,
  MAX_LABEL_HEIGHT,
  MIN_LABEL_HEIGHT,
} from './constants'

/** Fields a source needs to take part in the grouping. */
interface GroupableSource {
  id: string
  priority: number
  quality: string | null
  audioLanguage: string
  subtitleType: string
  hardsubLanguage: string | null
}

const heightOf = (quality: string | null): number | undefined => {
  const label =
    HEIGHT_LABEL_WITH_P.exec(quality ?? '')?.[1] ??
    HEIGHT_LABEL_BARE.exec(quality ?? '')?.[1]
  const height = Number(label)
  return height >= MIN_LABEL_HEIGHT && height <= MAX_LABEL_HEIGHT
    ? height
    : undefined
}

const groupKey = (source: GroupableSource): string =>
  [source.audioLanguage, source.subtitleType, source.hardsubLanguage].join('|')

/**
 * Attaches `alternativeQualities` to sources that have compatible peers.
 *
 * @remarks Peers share `audioLanguage`, `subtitleType` and `hardsubLanguage`
 * and have no recent failures. Heights come from the quality label
 * (`1080p`, `720p60`, `540`), not only the standard ladder. One entry per
 * distinct height (the first source wins, so health ranking decides). Sources
 * without alternatives are returned untouched, keeping the payload of
 * single-source episodes identical to before.
 *
 * @param sources - Ranked sources of one audio group
 * @param failureCounts - Recent failures per source id
 * @returns A new array with the field added where it applies
 */
export const withAlternativeQualities = <T extends GroupableSource>(
  sources: readonly T[],
  failureCounts: SourceFailureCounts = new Map()
): Array<T & { alternativeQualities?: AlternativeQuality[] }> =>
  sources.map((source) => {
    const own = heightOf(source.quality)
    if (own === undefined) return source
    const seen = new Set<number>([own])
    const alternatives: AlternativeQuality[] = []
    for (const peer of sources) {
      const height = heightOf(peer.quality)
      if (peer === source || height === undefined || seen.has(height)) continue
      if (groupKey(peer) !== groupKey(source)) continue
      if ((failureCounts.get(peer.id) ?? 0) > ALTERNATIVE_MAX_FAILURES) continue
      seen.add(height)
      alternatives.push({ id: peer.id, height })
    }
    return alternatives.length > 0
      ? { ...source, alternativeQualities: alternatives }
      : source
  })

/**
 * Ranks sources by health, then attaches their alternative qualities.
 *
 * @param sources - Sources of one audio group
 * @param failureCounts - Recent failures per source id
 * @returns The ranked sources with `alternativeQualities` where it applies
 */
export const rankWithAlternatives = <T extends GroupableSource>(
  sources: readonly T[],
  failureCounts: SourceFailureCounts
) =>
  withAlternativeQualities(
    rankSourcesByHealth(sources, failureCounts),
    failureCounts
  )
