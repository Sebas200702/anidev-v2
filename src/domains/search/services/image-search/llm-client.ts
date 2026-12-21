/**
 * Minimal OpenAI-compatible chat completion client shared by the grounded
 * disambiguation call (S24): configuration from the `IMAGE_SEARCH_LLM_*`
 * env vars, own timeout, token usage, never throws.
 *
 * @module domains/search/services/image-search/llm-client
 */

import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import { capSignal } from './deadline'
import { chatCompletionResponseSchema } from './vision-llm-prompt'

const DEFAULT_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta/openai'
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

/** Outcome of one chat completion. */
export type ChatOutcome =
  | {
      ok: true
      content: string
      promptTokens: number | null
      completionTokens: number | null
    }
  | { ok: false; error: string }

/** Options of {@link chatJson}. */
export type ChatOptions = {
  timeoutMs: number
  signal?: AbortSignal
  fetcher?: typeof fetch
}

const tokens = (usage: unknown, key: string): number | null => {
  const value = (usage as Record<string, unknown> | null | undefined)?.[key]
  return typeof value === 'number' ? value : null
}

/**
 * Sends `messages` in JSON mode. `null` when the API key is unset (not
 * configured); otherwise the content and token usage, or an error string.
 */
export async function chatJson(
  messages: unknown[],
  options: ChatOptions
): Promise<ChatOutcome | null> {
  const apiKey = env.IMAGE_SEARCH_LLM_API_KEY
  if (!apiKey) return null
  if (options.signal?.aborted) return { ok: false, error: 'aborted' }
  const baseUrl = (env.IMAGE_SEARCH_LLM_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/+$/,
    ''
  )
  try {
    const response = await (options.fetcher ?? fetch)(
      `${baseUrl}/chat/completions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: env.IMAGE_SEARCH_LLM_MODEL ?? DEFAULT_MODEL,
          response_format: { type: 'json_object' },
          messages,
        }),
        signal: capSignal(options.timeoutMs, options.signal),
      }
    )
    if (!response.ok) {
      logger.warn({ status: response.status }, 'Grounded LLM request failed')
      return { ok: false, error: `Vision LLM HTTP ${response.status}` }
    }
    const json: unknown = await response.json()
    const completion = chatCompletionResponseSchema.safeParse(json)
    const content = completion.success
      ? completion.data.choices[0]?.message.content
      : null
    if (!content) return { ok: false, error: 'Empty Vision LLM response' }
    const usage = (json as { usage?: unknown }).usage
    return {
      ok: true,
      content,
      promptTokens: tokens(usage, 'prompt_tokens'),
      completionTokens: tokens(usage, 'completion_tokens'),
    }
  } catch (err) {
    logger.warn({ err }, 'Grounded LLM request threw an error')
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}
