/**
 * Layer 3 image search provider client (S12, S23): OpenAI-compatible Vision
 * LLM fallback (Gemini 3.5 Flash-Lite by default) that identifies the anime
 * entry openly (titles, franchise, season, type, year, characters, certainty).
 *
 * @module domains/search/services/image-search/vision-llm
 */

import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import { capSignal } from './deadline'
import type { ImageInput } from './types'
import {
  chatCompletionResponseSchema,
  parseIdentification,
  SYSTEM_PROMPT,
  type VisionLlmSearchResult,
} from './vision-llm-parse'

export type {
  LlmIdentification,
  VisionLlmCandidate,
  VisionLlmSearchResult,
} from './vision-llm-parse'
export { LLM_CONFIDENT_THRESHOLD } from './vision-llm-parse'

const DEFAULT_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta/openai'
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const DEFAULT_TIMEOUT_MS = 20_000

const miss = (configured: boolean, error?: string): VisionLlmSearchResult => ({
  configured,
  confident: false,
  candidates: [],
  hint: null,
  ...(error ? { error } : {}),
})

function toImageUrl(input: ImageInput): string | null {
  if (input.bytes) {
    const mime = input.mimeType ?? 'image/jpeg'
    const base64 = Buffer.from(input.bytes).toString('base64')
    return `data:${mime};base64,${base64}`
  }
  if (input.url) {
    return input.url
  }
  return null
}

/**
 * Identify an anime from an image using an OpenAI-compatible Vision LLM.
 *
 * Returns `{ configured: false, confident: false, candidates: [], hint: null }`
 * when `IMAGE_SEARCH_LLM_API_KEY` is unset.
 */
export async function searchWithVisionLlm(
  input: ImageInput,
  deps?: { fetcher?: typeof fetch; timeoutMs?: number; signal?: AbortSignal }
): Promise<VisionLlmSearchResult> {
  const apiKey = env.IMAGE_SEARCH_LLM_API_KEY
  if (!apiKey) return miss(false)

  if (deps?.signal?.aborted) {
    return miss(true, 'aborted')
  }

  const imageUrl = toImageUrl(input)
  if (!imageUrl) {
    return miss(true, 'Image input requires bytes or url')
  }

  const baseUrl = (env.IMAGE_SEARCH_LLM_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/+$/,
    ''
  )
  const model = env.IMAGE_SEARCH_LLM_MODEL ?? DEFAULT_MODEL
  const fetcher = deps?.fetcher ?? fetch
  const timeoutMs = deps?.timeoutMs ?? DEFAULT_TIMEOUT_MS

  try {
    const response = await fetcher(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Identify which anime this image is from.',
              },
              {
                type: 'image_url',
                image_url: { url: imageUrl, detail: 'low' },
              },
            ],
          },
        ],
      }),
      signal: capSignal(timeoutMs, deps?.signal),
    })

    if (!response.ok) {
      const error = `Vision LLM HTTP ${response.status}`
      logger.warn({ status: response.status }, 'Vision LLM request failed')
      return miss(true, error)
    }

    const json: unknown = await response.json()
    const completion = chatCompletionResponseSchema.safeParse(json)
    const content = completion.success
      ? completion.data.choices[0]?.message.content
      : null

    if (!content) {
      logger.warn('Vision LLM returned empty completion content')
      return miss(true, 'Empty Vision LLM response')
    }

    const parsed = parseIdentification(content)
    if (!parsed) {
      logger.warn('Vision LLM JSON failed schema validation')
      return miss(true, 'Invalid Vision LLM JSON payload')
    }
    if (!parsed.candidate) {
      return miss(true)
    }
    return {
      configured: true,
      confident: parsed.confident,
      candidates: [parsed.candidate],
      hint: parsed.candidate.animeTitle,
      identification: parsed.identification,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    logger.warn({ err }, 'Vision LLM request threw an error')
    return miss(true, message)
  }
}
