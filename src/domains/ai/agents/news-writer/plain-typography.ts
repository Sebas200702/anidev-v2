/**
 * Models write no-break and narrow spaces and hyphens: titles break inside a
 * word and the checks miss the dates the pages give.
 *
 * @module domains/ai/agents/news-writer/plain-typography
 */
import type { AiResult } from '@lib/ai'

const SPACES = /[\u00a0\u2000-\u200a\u202f\u205f]/g
const HYPHENS = /[\u2010\u2011]/g

const plainValue = (value: unknown): unknown => {
  if (typeof value === 'string') {
    return value.replace(SPACES, ' ').replace(HYPHENS, '-')
  }
  if (Array.isArray(value)) return value.map(plainValue)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, plainValue(item)])
  )
}

/** Every string of an answer, once, where it enters. */
export const plainAnswer = <T>(result: AiResult<T>): AiResult<T> =>
  result.ok ? { ...result, output: plainValue(result.output) as T } : result
