/**
 * Tolerant reading of the grounded answer (S24): `mal_id` may be a number or
 * a numeric string, `none` / `null` mean "none", confidence is clamped to 0..1
 * and the reason is optional.
 *
 * @module domains/search/services/image-search/grounded-parse
 */

import type { EntryMatch } from '@ai/agents'
import type { GroundedVerdict } from './grounded-types'

function toMalId(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value.trim()) : value
  return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : null
}

/** Maps the agent's answer into a verdict. */
export function toGroundedVerdict(d: EntryMatch): GroundedVerdict {
  return {
    malId: toMalId(d.mal_id),
    confidence: Math.min(1, Math.max(0, d.confidence)),
    reason: typeof d.reason === 'string' ? d.reason.trim().slice(0, 300) : '',
  }
}
