/**
 * What one piece of text says that the input does not.
 *
 * @module domains/ai/agents/news-writer/check-draft/findings
 */
import type { NewsWriterInput } from '@ai/agents/news-writer/types'
import { isKnownDate, readDates } from './dates'
import { unknownNames, wordsOf } from './names'
import { readNumbers } from './numbers'
import { stockPhrases } from './phrases'
import type { Finding } from './types'

const QUOTED =
  /"([^"]+)"|“([^”]+)”|«([^»]+)»|(?<!\p{L})['‘]([^'‘’]+)['’](?!\p{L})/gu

const flat = (text: string) =>
  text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^ |[ .,;:!?]+$/g, '')

export const knowledgeOf = (input: NewsWriterInput) => {
  const lines = [...input.facts, ...input.catalog].map(({ text }) => text)
  const text = [...lines, ...input.sources].join('\n')
  const { dates } = readDates(text)
  // Facts may be in either language.
  const numbers = new Set(
    [...readNumbers(text, 'es'), ...readNumbers(text, 'en')].map(
      ({ value }) => value
    )
  )
  return {
    language: input.language,
    text,
    flat: flat(text),
    words: wordsOf(text),
    dates,
    numbers,
  }
}

type Knowledge = ReturnType<typeof knowledgeOf>

export const findingsOf = (
  text: string,
  known: Knowledge,
  isHeading: boolean
): Finding[] => {
  const { dates, rest } = readDates(text)
  const unknownDates = dates
    .filter((date) => !isKnownDate(date, known.dates, known.numbers))
    .sort((a, b) => a.start - b.start)
  const found = (kind: Finding['kind'], texts: string[]) =>
    texts.map((text) => ({ kind, text }))
  return [
    ...found(
      'date',
      unknownDates.map((date) => date.text)
    ),
    ...found(
      'number',
      readNumbers(rest, known.language)
        .filter(({ value }) => !known.numbers.has(value))
        .map((number) => number.text)
    ),
    ...found(
      'quote',
      [...text.matchAll(QUOTED)]
        .map((match) => match.slice(1).find(Boolean) ?? '')
        .filter((quote) => !known.flat.includes(flat(quote)))
    ),
    ...found('name', unknownNames(text, known.words, isHeading)),
    ...found('phrase', stockPhrases(text, known.text)),
  ]
}
