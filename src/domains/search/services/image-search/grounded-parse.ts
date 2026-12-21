/**
 * Tolerant parse of the grounded answer (S24): `mal_id` may be a number or a
 * numeric string, `none` / `null` / an id outside the offered entries mean
 * "none", confidence is clamped to 0..1 and the reason is optional.
 *
 * @module domains/search/services/image-search/grounded-parse
 */

import { z } from 'zod'
import type { GroundedVerdict } from './grounded-types'
import { parseJsonObject } from './vision-llm-parse'

const verdictSchema = z.object({
  mal_id: z.unknown().optional(),
  confidence: z.coerce.number().default(0),
  reason: z.unknown().optional(),
})

function toMalId(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value.trim()) : value
  return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : null
}

/** Parses the model's JSON; `null` when it does not match at all. */
export function parseGroundedVerdict(content: string): GroundedVerdict | null {
  const payload = verdictSchema.safeParse(parseJsonObject(content))
  if (!payload.success) return null
  const d = payload.data
  return {
    malId: toMalId(d.mal_id),
    confidence: Math.min(1, Math.max(0, d.confidence)),
    reason: typeof d.reason === 'string' ? d.reason.trim().slice(0, 300) : '',
  }
}
