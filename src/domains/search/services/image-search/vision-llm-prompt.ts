/**
 * Prompt and response schema of the Vision LLM identification (S12, S23).
 * The model is asked for the entry, not only the name: franchise, season,
 * part, type, year, characters, studio and visual cues, plus an explicit
 * entry certainty so a franchise-only guess never passes as an exact entry.
 *
 * @module domains/search/services/image-search/vision-llm-prompt
 */

import { z } from 'zod'

export const SYSTEM_PROMPT =
  'You are an expert anime visual identifier. Identify the exact anime entry ' +
  '(franchise, season, cour and type), not just the franchise name. ' +
  'Respond ONLY with a JSON object: ' +
  '{"title_romaji":string|null,"title_english":string|null,"title_native":string|null,' +
  '"franchise":string|null,"season_number":number|null,"part":string|null,' +
  '"entry_type":"TV"|"Movie"|"OVA"|"ONA"|"Special"|null,' +
  '"season_or_year":string|null,"characters":string[],"studio":string|null,' +
  '"visual_cues":string[],"entry_certainty":"exact_entry"|"franchise_only",' +
  '"confidence":number}. ' +
  'season_or_year is like "Winter 2026" or "2019". characters are names you ' +
  'recognise in the image. visual_cues are what you used (character design, ' +
  'era, art style changes). confidence is between 0 and 1. ' +
  'Use entry_certainty "franchise_only" when you know the franchise but cannot ' +
  'tell which season or entry; never guess a season you are unsure of. ' +
  'If you are unsure of the anime, return null titles and a low confidence.'

/** Minimum confidence for the identification to count as confident. */
export const LLM_CONFIDENT_THRESHOLD = 0.7

const text = z
  .unknown()
  .optional()
  .transform((v) => {
    if (typeof v !== 'string') return null
    return v.trim() || null
  })

const integer = z
  .unknown()
  .optional()
  .transform((v) => {
    const n = typeof v === 'string' ? Number(v) : v
    return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : null
  })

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

const certainty = z
  .unknown()
  .optional()
  .transform((v) => (v === 'exact_entry' ? 'exact_entry' : 'franchise_only'))

/** Tolerant: every field but `confidence` may be missing or malformed. */
export const identificationSchema = z.object({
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

export const chatCompletionResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
        }),
      })
    )
    .default([]),
})
