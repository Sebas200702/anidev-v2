/**
 * Waits out the per-minute limit of the reader's provider, once, when it is
 * short. The next provider on the list may be far worse than a minute.
 *
 * @module domains/ai/agents/news-reader/patient
 */
import type { AiResult } from '@lib/ai'
import { cooldownLeft } from '@lib/ai/cooldown'
import { PROVIDERS } from '@lib/ai/providers/entries'
import { logger } from '@utils/logger-util'

const MINUTE_MS = 60_000
const MARGIN_MS = 500

const msToReset = async (provider: string): Promise<number> => {
  const models = PROVIDERS.find(({ id }) => id === provider)?.models ?? []
  const text = models.filter(({ modality }) => modality === 'text')
  const scopes = [provider, ...text.map(({ id }) => `${provider}/${id}`)]
  const left = Math.max(...(await Promise.all(scopes.map(cooldownLeft))))
  // No pause: our own ledger refused, and its window ends with the minute.
  return left > 0 ? left : MINUTE_MS - (Date.now() % MINUTE_MS)
}

export const patiently = async <T>(
  provider: string,
  ask: () => Promise<AiResult<T>>
): Promise<AiResult<T>> => {
  const first = await ask()
  if (first.ok || first.error.reason !== 'exhausted') return first
  try {
    const wait = await msToReset(provider)
    if (wait > MINUTE_MS) return first
    await new Promise((resolve) => setTimeout(resolve, wait + MARGIN_MS))
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'News reader did not wait')
    return first
  }
  return ask()
}
