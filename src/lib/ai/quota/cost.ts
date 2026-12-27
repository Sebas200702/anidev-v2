/**
 * What a call costs in the unit of a limit.
 *
 * @module lib/ai/quota/cost
 */
import type { UnitRates } from '@lib/ai/providers/types'
import type { AiUsage } from '@lib/ai/types'

/** Units that are reported as usage amounts under their own name. */
const COUNTED = new Set(['images', 'characters', 'audioSeconds'])

/**
 * @returns The amount, rounded up. A provider unit without a rate costs more
 * than any limit, so the model is refused instead of under-counted.
 */
export const costOf = (
  unit: string,
  usage: AiUsage,
  rates?: UnitRates
): number => {
  if (unit === 'requests') return 1
  if (unit === 'tokens') {
    return (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0)
  }
  const rate = rates?.[unit]
  if (rate) {
    const millionths = Object.entries(rate).reduce(
      (total, [name, value]) => total + (usage[name] ?? 0) * value,
      0
    )
    return Math.ceil(millionths / 1_000_000)
  }
  if (COUNTED.has(unit)) return Math.ceil(usage[unit] ?? 0)
  return Number.MAX_SAFE_INTEGER
}
