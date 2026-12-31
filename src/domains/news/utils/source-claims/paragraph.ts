/**
 * Where on its page the quote of a claim stands.
 *
 * @module domains/news/utils/source-claims/paragraph
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { cutOf, spanIn } from './cut-quote'
import { datedValue } from './dated'
import { isDate } from './kinds'
import { holds } from './words'

/** A page's "voices the the hero" is quoted without the slip. */
export const once = (text: string) =>
  text.replace(/\b(the|a|an|of|to) \1\b/gi, '$1')

const MAX_LIST_LINE = 120

/**
 * The paragraph that holds the quote: the named one, else a line of the list it
 * opens, which models count as part of it.
 */
export const paragraphOf = (
  { paragraphs }: SourcePage,
  { paragraph, quote }: QuotedClaim
): number | null => {
  const parts = cutOf(quote)
  const has = (at: number) => {
    const text = once(paragraphs[at] ?? '')
    return parts ? !!spanIn(text, parts) : holds(text, quote)
  }
  const named = paragraph - 1
  if (has(named)) return paragraph
  if (!paragraphs[named]?.endsWith(':')) return null
  for (let at = named + 1; at < paragraphs.length; at++) {
    if (paragraphs[at].length > MAX_LIST_LINE) return null
    if (has(at)) return at + 1
  }
  return null
}

/**
 * A cut quote is read as the page has it, gaps and all, so no "not" hides; and
 * what was cut out backs no value.
 *
 * @returns `null` when no part of a cut quote holds the value
 */
export const quoteOn = (
  { kind, value, quote }: QuotedClaim,
  paragraph: string
): string | null => {
  const parts = cutOf(quote)
  if (!parts) return quote
  const isQuoted = parts.some((part) =>
    isDate(kind) ? datedValue(value, part) !== null : holds(part, value)
  )
  return isQuoted || kind === 'trailer' ? spanIn(paragraph, parts) : null
}
