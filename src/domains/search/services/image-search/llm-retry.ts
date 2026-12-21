/**
 * One bounded retry of the open Vision LLM call (S24 diagnosis): Gemini
 * Flash-Lite answers a few percent of calls with a transient 503 or a
 * malformed JSON payload, which left `layer: none` with no hint. HTTP 429
 * quota errors are not retried (an immediate second call hits the same
 * per-minute limit). A retry runs only while the budget still holds a full
 * LLM call.
 *
 * @module domains/search/services/image-search/llm-retry
 */

import type { Deadline } from './deadline'
import type { VisionLlmSearchResult } from './vision-llm'

/** Remaining budget required to retry the LLM (equals the first-call floor). */
export const LLM_RETRY_MIN_REMAINING_MS = 2_500

const TRANSIENT =
  /HTTP 5\d\d|Invalid Vision LLM JSON|Empty Vision LLM|fetch failed|ECONNRESET|socket/i

/** `true` for a provider failure that a second attempt can fix. */
export function isTransientLlmError(error: string | undefined): boolean {
  return Boolean(error && TRANSIENT.test(error))
}

/**
 * Runs `call`, and once more when it failed transiently and at least
 * {@link LLM_RETRY_MIN_REMAINING_MS} of the budget is left.
 */
export async function withLlmRetry(
  call: () => Promise<VisionLlmSearchResult>,
  deadline: Pick<Deadline, 'remaining' | 'expired'>,
  signal: AbortSignal
): Promise<VisionLlmSearchResult> {
  const first = await call()
  if (
    !isTransientLlmError(first.error) ||
    signal.aborted ||
    deadline.expired() ||
    deadline.remaining() < LLM_RETRY_MIN_REMAINING_MS
  ) {
    return first
  }
  return call()
}
