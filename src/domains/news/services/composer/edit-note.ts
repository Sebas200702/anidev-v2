/**
 * What one request to the editor cost, and how many sentences it changed.
 *
 * @module domains/news/services/composer/edit-note
 */
import type { editSentences } from '@ai/agents/news-editor'
import type { Ledger } from './ledger'

export const noteEdit = (
  ledger: Ledger | undefined,
  result: Awaited<ReturnType<typeof editSentences>>,
  changed: number
) => {
  const { inputTokens = 0, outputTokens = 0 } = result.ok
    ? result.usage
    : (result.error?.usage ?? {})
  ledger?.note('editor', {
    requests: (result.ok ? result.requests : result.error?.requests) ?? 1,
    tokens: inputTokens + outputTokens,
    changed,
    ...(result.ok && { model: result.model }),
  })
}
