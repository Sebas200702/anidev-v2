/**
 * Answer of the open identification.
 *
 * @module domains/ai/agents/anime-identification/schema
 * @remarks `meta` only describes the JSON type to the provider; parsing stays
 * tolerant.
 */
import { z } from 'zod'

const text = z
  .unknown()
  .optional()
  .transform((v) => {
    if (typeof v !== 'string') return null
    return v.trim() || null
  })
  .meta({ type: ['string', 'null'] })

const integer = z
  .unknown()
  .optional()
  .transform((v) => {
    const n = typeof v === 'string' ? Number(v) : v
    return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : null
  })
  .meta({ type: ['integer', 'null'] })

const textList = z
  .unknown()
  .optional()
  .transform((v) =>
    Array.isArray(v)
      ? v
          .filter((s): s is string => typeof s === 'string')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8)
      : []
  )
  .meta({ type: 'array', items: { type: 'string' } })

const certainty = z
  .unknown()
  .optional()
  .transform((v) => (v === 'exact_entry' ? 'exact_entry' : 'franchise_only'))
  .meta({ type: 'string', enum: ['exact_entry', 'franchise_only'] })

/** Tolerant: every field but `confidence` may be missing or malformed. */
export const animeIdentificationSchema = z.object({
  title_romaji: text,
  title_english: text,
  title_native: text,
  franchise: text,
  season_number: integer,
  part: text,
  entry_type: text,
  season_or_year: text,
  characters: textList,
  studio: text,
  visual_cues: textList,
  entry_certainty: certainty,
  confidence: z.coerce.number().min(0).max(1).default(0),
})

export type AnimeIdentification = z.output<typeof animeIdentificationSchema>
