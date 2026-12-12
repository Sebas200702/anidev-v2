/**
 * Alternative qualities across sources (HLS quality case D).
 *
 * @module domains/streaming/services/streaming/alternatives
 * @remarks
 * Several single-quality sources of the same audio and subtitle mode are NOT
 * merged into one master (segments and keyframes are not aligned). Each source
 * instead lists the others as alternative qualities; the client switches
 * source keeping `currentTime`. Only heights are exposed, never server names.
 */
import { inferHeight } from '../../playlist/quality'

/** Fields a source needs to take part in the grouping. */
interface GroupableSource {
  id: number
  quality: string | null
  audioLanguage: string
  subtitleType: string
  hardsubLanguage: string | null
}

/** One alternative quality: another source and its height. */
export interface AlternativeQuality {
  id: number
  height: number
}

const HEIGHT_LABEL = /(\d{3,4})p?\b/

const heightOf = (quality: string | null): number | undefined => {
  const label = quality?.match(HEIGHT_LABEL)?.[1]
  return label ? inferHeight(`/${label}/`) : undefined
}

const groupKey = (source: GroupableSource): string =>
  [source.audioLanguage, source.subtitleType, source.hardsubLanguage].join('|')

/**
 * Attaches `alternativeQualities` to sources that have compatible peers.
 *
 * @remarks Peers share `audioLanguage`, `subtitleType` and `hardsubLanguage`.
 * One entry per distinct height (the first source wins, so health ranking
 * decides). Sources without alternatives are returned untouched, keeping the
 * payload of single-source episodes identical to before.
 *
 * @param sources - Ranked sources of one audio group
 * @returns A new array with the field added where it applies
 */
export const withAlternativeQualities = <T extends GroupableSource>(
  sources: readonly T[]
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
      seen.add(height)
      alternatives.push({ id: peer.id, height })
    }
    return alternatives.length > 0
      ? { ...source, alternativeQualities: alternatives }
      : source
  })
