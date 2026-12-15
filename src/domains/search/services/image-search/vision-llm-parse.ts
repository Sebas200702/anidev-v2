/**
 * Prompt, response schema and parsing of the Vision LLM identification (S12).
 *
 * @module domains/search/services/image-search/vision-llm-parse
 */

import { z } from 'zod'

export const SYSTEM_PROMPT =
  'You are an expert anime visual identifier. Identify which anime this image is from. ' +
  'Respond ONLY with a JSON object: ' +
  '{"title_romaji":string|null,"title_english":string|null,"title_native":string|null,' +
  '"season_or_year":string|null,"confidence":number}. ' +
  'confidence is between 0 and 1. If you are unsure, return null titles and a low confidence.'

/** Minimum confidence for the identification to count as confident. */
export const LLM_CONFIDENT_THRESHOLD = 0.7

const titleField = z.string().nullable().optional().default(null)

const identificationSchema = z.object({
  title_romaji: titleField,
  title_english: titleField,
  title_native: titleField,
  season_or_year: titleField,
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

/** Open anime identification returned by the Vision LLM. */
export type LlmIdentification = {
  titleRomaji: string | null
  titleEnglish: string | null
  titleNative: string | null
  seasonOrYear: string | null
  confidence: number
}

/** Hint-shaped view of the identification (feeds the response `llmHint`). */
export type VisionLlmCandidate = {
  animeTitle: string
  nativeTitle: string | null
  characterName: string | null
  confidence: 'high' | 'medium' | 'low'
}

/** Result returned by {@link searchWithVisionLlm}. */
export type VisionLlmSearchResult = {
  configured: boolean
  confident: boolean
  candidates: VisionLlmCandidate[]
  hint: string | null
  /** Parsed identification; absent when nothing usable came back. */
  identification?: LlmIdentification
  error?: string
}

export function stripJsonFences(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim()
  }
  return trimmed
}

/** Parses the model's JSON `content`; `null` when it does not match. */
export function parseIdentification(content: string): {
  identification: LlmIdentification
  confident: boolean
  candidate: VisionLlmCandidate | null
} | null {
  const payload = identificationSchema.safeParse(
    JSON.parse(stripJsonFences(content))
  )
  if (!payload.success) return null
  const d = payload.data
  const identification: LlmIdentification = {
    titleRomaji: d.title_romaji?.trim() || null,
    titleEnglish: d.title_english?.trim() || null,
    titleNative: d.title_native?.trim() || null,
    seasonOrYear: d.season_or_year?.trim() || null,
    confidence: d.confidence,
  }
  const animeTitle =
    identification.titleRomaji ??
    identification.titleEnglish ??
    identification.titleNative
  if (!animeTitle) return { identification, confident: false, candidate: null }
  const level =
    d.confidence >= LLM_CONFIDENT_THRESHOLD
      ? 'high'
      : d.confidence >= 0.4
        ? 'medium'
        : 'low'
  return {
    identification,
    confident: d.confidence >= LLM_CONFIDENT_THRESHOLD,
    candidate: {
      animeTitle:
        identification.titleRomaji ?? identification.titleEnglish ?? animeTitle,
      nativeTitle: identification.titleNative,
      characterName: null,
      confidence: level,
    },
  }
}
