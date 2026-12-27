/**
 * The main claim that nobody else gives, on the sentence that tells it.
 *
 * @module domains/news/utils/news-doubts/unconfirmed
 */
import type { Doubt, GateInput } from './types'

const SENTENCE = /(?<=[.!?])\s+(?=\p{Lu}|["“'])/u

export const unconfirmed = (
  { isConfirmed, why, terms }: GateInput['main'],
  texts: string[]
): Doubt[] => {
  if (isConfirmed) return []
  const sentences = texts.flatMap((text) => text.split(SENTENCE))
  const quote = terms
    .map((term) =>
      sentences.find((text) => text.toLowerCase().includes(term.toLowerCase()))
    )
    .find(Boolean)
  return [
    {
      code: 'unconfirmed',
      ...(quote && { quote: quote.trim() }),
      ...(why && { detail: why }),
    },
  ]
}
