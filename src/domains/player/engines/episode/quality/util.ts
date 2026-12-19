/**
 * Quality preference resolution (E1).
 *
 * @module domains/player/engines/episode/quality/util
 * @remarks
 * The preference is a mode plus a height, never a level index. Options merge
 * the real HLS levels with "virtual" qualities: single-quality sibling
 * sources of the same audio (case D of the normalization), which switch the
 * source instead of the level.
 */
import type { QualityPref } from '@player/types'
import type { AlternativeQuality } from '@player/engines/episode/types'

/** One selectable quality. */
export interface QualityOption {
  height: number
  /** Set for a virtual quality: the sibling source that plays it. */
  sourceId?: string
}

/** `'auto'` leaves the choice to adaptive bitrate. */
export type QualityChoice = QualityOption | 'auto'

/**
 * Merges the HLS levels with alternative sources, highest first.
 *
 * @param levelHeights - Heights of the loaded manifest (any order, repeats ok)
 * @param alternatives - `alternativeQualities` of the playing source
 */
export const mergeQualityOptions = (
  levelHeights: readonly number[],
  alternatives: readonly AlternativeQuality[] = []
): QualityOption[] => {
  const options = new Map<number, QualityOption>()
  for (const height of levelHeights)
    if (height > 0 && !options.has(height)) options.set(height, { height })
  for (const { height, id: sourceId } of alternatives)
    if (height > 0 && !options.has(height))
      options.set(height, { height, sourceId })
  return [...options.values()].sort((a, b) => b.height - a.height)
}

/**
 * Applies the preference to the available options.
 *
 * `fixed` picks the same height, else the nearest below, else the nearest
 * above. With no options the choice is `'auto'`.
 */
export const resolveQuality = (
  pref: QualityPref,
  options: readonly QualityOption[]
): QualityChoice => {
  if (pref.mode === 'auto' || options.length === 0) return 'auto'
  const sorted = [...options].sort((a, b) => b.height - a.height)
  const [highest] = sorted
  if (pref.mode === 'max') return highest ?? 'auto'
  const exactOrBelow = sorted.find(({ height }) => height <= pref.height)
  return exactOrBelow ?? sorted.at(-1) ?? 'auto'
}
