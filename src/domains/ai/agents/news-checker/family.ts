/**
 * Models of one family share their mistakes, whoever serves them.
 *
 * @module domains/ai/agents/news-checker/family
 */
import { PROVIDERS } from '@lib/ai/providers/entries'

/** Picks its model on each call: it could be the writer's. */
const ROUTERS = ['kilo-auto/free']

/** `google/gemma-4-31b-it:free` and `gemini-3.5-flash-lite`: `google`. */
export const familyOf = (model: string): string | null => {
  if (ROUTERS.includes(model)) return null
  const name = model.toLowerCase().split('/').at(-1) ?? ''
  const family = name.match(/^[a-z]+/)?.[0] ?? null
  // Both are Google's, and share their mistakes.
  return family === 'gemini' || family === 'gemma' ? 'google' : family
}

/** @returns Ids of the models that may not read what `writer` wrote */
export const relativesOf = (writer: string): string[] => {
  const family = familyOf(writer)
  const related = PROVIDERS.flatMap(({ models }) => models)
    .map(({ id }) => id)
    .filter((id) => familyOf(id) === family)
  return [...new Set([writer, ...related, ...ROUTERS])]
}
