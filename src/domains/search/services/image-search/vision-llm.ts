/**
 * Layer 3 of image search (S12, S23): the identification agent names the
 * anime entry openly (titles, franchise, season, type, year, characters,
 * certainty).
 *
 * @module domains/search/services/image-search/vision-llm
 */

import { identifyAnime, isImageAgentAvailable } from '@ai/agents'
import { logger } from '@utils/logger-util'
import { queryImage } from './query-image'
import type { ImageInput } from './types'
import {
  parseIdentification,
  type VisionLlmSearchResult,
} from './vision-llm-parse'

export type {
  LlmIdentification,
  VisionLlmCandidate,
  VisionLlmSearchResult,
} from './vision-llm-parse'
export { LLM_CONFIDENT_THRESHOLD } from './vision-llm-parse'

const miss = (configured: boolean, error?: string): VisionLlmSearchResult => ({
  configured,
  confident: false,
  candidates: [],
  hint: null,
  ...(error ? { error } : {}),
})

/**
 * Identify an anime from an image, within `budgetMs`.
 *
 * Answers `configured: false` when no provider can serve the image, with
 * `exhausted` when that is only for now (quota or cooldown).
 */
export async function searchWithVisionLlm(
  input: ImageInput,
  { signal, budgetMs }: { signal?: AbortSignal; budgetMs?: number } = {}
): Promise<VisionLlmSearchResult> {
  if (!isImageAgentAvailable()) return miss(false)
  if (signal?.aborted) return miss(true, 'aborted')

  const startedAt = Date.now()
  try {
    const image = await queryImage(input, signal, budgetMs)
    if (!image) return miss(true, 'Image input requires bytes or url')
    const left = budgetMs && budgetMs - (Date.now() - startedAt)
    const run = await identifyAnime(image, { signal, budgetMs: left })
    if (!run.ok) {
      const { reason, code } = run.error
      if (reason === 'unavailable') return miss(false)
      if (reason === 'exhausted') return { ...miss(false), exhausted: true }
      return miss(true, code === 'aborted' ? code : `Vision LLM ${code}`)
    }
    const parsed = parseIdentification(run.output)
    if (!parsed.candidate) return miss(true)
    return {
      configured: true,
      confident: parsed.confident,
      candidates: [parsed.candidate],
      hint: parsed.candidate.animeTitle,
      identification: parsed.identification,
    }
  } catch (err) {
    const name = err instanceof Error ? err.name : 'Unknown error'
    logger.warn({ error: name }, 'Vision LLM request threw an error')
    return miss(true, name)
  }
}
