/**
 * Answer of the grounded disambiguation.
 *
 * @module domains/ai/agents/anime-entry-match/schema
 * @remarks `meta` only describes the JSON type to the provider; parsing stays
 * tolerant.
 */
import { z } from 'zod'

export const entryMatchSchema = z.object({
  mal_id: z
    .unknown()
    .optional()
    .meta({ type: ['integer', 'null'] }),
  confidence: z.coerce.number().default(0),
  reason: z.unknown().optional().meta({ type: 'string' }),
})

export type EntryMatch = z.output<typeof entryMatchSchema>
