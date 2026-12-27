/**
 * Types and grading of the Vision LLM identification (S12, S23).
 *
 * @module domains/search/services/image-search/vision-llm-parse
 */

import type { AnimeIdentification } from '@ai/agents'

/** Minimum confidence for the identification to count as confident. */
export const LLM_CONFIDENT_THRESHOLD = 0.7

/** Open anime identification returned by the Vision LLM. */
export type LlmIdentification = {
  titleRomaji: string | null
  titleEnglish: string | null
  titleNative: string | null
  seasonOrYear: string | null
  /** Franchise name as the model sees it (S23). */
  franchise?: string | null
  /** Season number the model claims (S23); `null` when unknown. */
  seasonNumber?: number | null
  /** Part or cour label (S23). */
  part?: string | null
  /** `TV` / `Movie` / `OVA` / `ONA` / `Special` (S23). */
  entryType?: string | null
  /** Recognised character names (S23). */
  characters?: string[]
  studio?: string | null
  /** Visual cues the model says it used (S23). */
  visualCues?: string[]
  /** `exact_entry` only when the model is sure of the season / entry (S23). */
  entryCertainty?: 'exact_entry' | 'franchise_only'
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
  /** Every provider is over quota or cooling down: not a lasting answer. */
  exhausted?: boolean
}

/** Maps the agent's answer into our own types and grades it. */
export function parseIdentification(d: AnimeIdentification): {
  identification: LlmIdentification
  confident: boolean
  candidate: VisionLlmCandidate | null
} {
  const identification: LlmIdentification = {
    titleRomaji: d.title_romaji,
    titleEnglish: d.title_english,
    titleNative: d.title_native,
    seasonOrYear: d.season_or_year,
    franchise: d.franchise,
    seasonNumber: d.season_number,
    part: d.part,
    entryType: d.entry_type,
    characters: d.characters,
    studio: d.studio,
    visualCues: d.visual_cues,
    entryCertainty: d.entry_certainty,
    confidence: d.confidence,
  }
  const animeTitle =
    identification.titleRomaji ??
    identification.titleEnglish ??
    identification.titleNative ??
    identification.franchise
  if (!animeTitle) return { identification, confident: false, candidate: null }
  let level: 'high' | 'medium' | 'low' = 'low'
  if (d.confidence >= LLM_CONFIDENT_THRESHOLD) level = 'high'
  else if (d.confidence >= 0.4) level = 'medium'
  return {
    identification,
    confident: d.confidence >= LLM_CONFIDENT_THRESHOLD,
    candidate: {
      animeTitle:
        identification.titleRomaji ?? identification.titleEnglish ?? animeTitle,
      nativeTitle: identification.titleNative,
      characterName: identification.characters?.[0] ?? null,
      confidence: level,
    },
  }
}
