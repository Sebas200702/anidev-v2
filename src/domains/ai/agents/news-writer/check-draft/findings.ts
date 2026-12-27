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
import { misspelled } from './spelling'
import type { Finding } from './types'

const QUOTED =
  /"([^"]+)"|“([^”]+)”|«([^»]+)»|(?<!\p{L})['‘]([^'‘’]+)['’](?!\p{L})/gu

/** Ids cited in brackets, which belong in `factIds` only. */
const CITED = /[([]\s*[\p{L}\d_-]+(?:\s*,\s*[\p{L}\d_-]+)*\s*[)\]]/gu
/** A name followed by itself in parentheses. */
const DOUBLED = /(\p{Lu}[^.()\n]{2,80}?) \(\1\)/gu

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
    ids: new Set([...input.facts, ...input.catalog].map(({ id }) => id)),
    flat: flat(text),
    words: wordsOf(text),
    dates,
    numbers,
  }
}

type Knowledge = ReturnType<typeof knowledgeOf>

const isCitation = (cited: string, ids: ReadonlySet<string>) =>
  cited
    .slice(1, -1)
    .split(',')
    .every((id) => ids.has(id.trim()))

export const findingsOf = (
  written: string,
  known: Knowledge,
  isHeading: boolean
): Finding[] => {
  const cited: string[] = []
  // Taken out first, so an id is not read again as a number.
  const text = written.replace(CITED, (match) => {
    if (!isCitation(match, known.ids)) return match
    cited.push(match)
    return ''
  })
  const { dates, rest } = readDates(text)
  const unknownDates = dates
    .filter((date) => !isKnownDate(date, known.dates, known.numbers))
    .sort((a, b) => a.start - b.start)
  const found = (kind: Finding['kind'], texts: string[]) =>
    texts.map((text) => ({ kind, text }))
  return [
    ...found('fact-id', cited),
    ...found(
      'phrase',
      [...text.matchAll(DOUBLED)].map(([match]) => match)
    ),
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
    ...found(
      'spelling',
      known.language === 'es' ? misspelled(text, known.words) : []
    ),
  ]
}
