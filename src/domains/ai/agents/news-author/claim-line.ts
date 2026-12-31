/**
 * One claim per line: what cannot be read as one is dropped, and counted.
 *
 * @module domains/ai/agents/news-author/claim-line
 */
import { type Extra, extrasOf, isPlain, pairsOf } from './claim-extras'
import { asAsked } from './claim-forms'

export const CLAIM_KINDS = [
  'new-season',
  'new-anime',
  'new-episode',
  'film',
  'new-manga',
  'ending',
  'delay',
  'trailer',
  'license',
  'death',
  'title',
  'premiere',
  'streaming_start',
  'release',
  'event',
  'announced_on',
  'cast',
  'staff',
  'studio',
  'opening_song',
  'ending_song',
  'insert_song',
  'theme_song',
  'streaming',
  'announcer',
] as const
export type ClaimKind = (typeof CLAIM_KINDS)[number]

export interface QuotedClaim {
  novelty: 'new' | 'background'
  kind: ClaimKind
  value: string
  extras: Partial<Record<Extra, string>>
  source: number
  paragraph: number
  quote: string
  /** Set by code: the page gives it without saying when it was known. */
  isListed?: boolean
}

const MAX_CLAIMS = 10
const MAX_QUOTE_WORDS = 32
const PLACE = /^S(\d{1,2})P(\d{1,2})$/
/** `...|S1P2|"quote"`, the place maybe written as an extra. */
const LAST = /^([^]*?[|;]\s*(?:place=\s*)?S\d{1,2}P\d{1,2})\s*\|\s*"(.+)"$/
/** `...;quote="quote"`, maybe with extras after it. */
const LABELLED = /^([^]*?)[|;]\s*quote=\s*"(.+)"((?:\s*[|;][^"]*)?)$/

/** `new_episode` is new-episode, and `theme-song` theme_song. */
const spelled = (kind: string) => kind.replaceAll('-', '_')
const KINDS = new Map(CLAIM_KINDS.map((kind) => [spelled(kind), kind]))

/** The quote goes first: it may hold any mark of the line. */
const quoteOf = (line: string) => {
  const last = LAST.exec(line)
  if (last) return { fields: last[1], quote: last[2] }
  const [, before, quote, after] = LABELLED.exec(line) ?? []
  return quote ? { fields: `${before}${after}`, quote } : null
}

/** Why a line was dropped: a code, never its text. */
export type DropReason =
  'fields' | 'kind' | 'place' | 'quote' | 'extras' | 'value'

const strictly = (line: string): QuotedClaim | DropReason => {
  const found = quoteOf(line)
  if (!found) {
    if (line.split('|').length < 4) return 'fields'
    return /S\d{1,2}\s?P\d/i.test(line) ? 'quote' : 'place'
  }
  const [novelty, kind, value, ...rest] = found.fields
    .split('|')
    .map((field) => field.trim())
  const own = PLACE.test(rest.at(-1) ?? '') ? rest.pop() : undefined
  if (!rest.length) return 'fields'
  // Some models part the extras with the field mark.
  const pairs = pairsOf(rest.join(';'))
  const said = pairs.filter(([key]) => key === 'place')
  const at = PLACE.exec(own ?? (said.length === 1 ? said[0][1] : ''))
  const extras = extrasOf(pairs)
  const known = KINDS.get(spelled(kind ?? ''))
  if (novelty !== 'new' && novelty !== 'background') return 'fields'
  if (!known) return 'kind'
  if (!at) return 'place'
  if (!extras) return 'extras'
  if (!isPlain(value)) return 'value'
  const quote = found.quote.replaceAll('\\"', '"')
  if (quote.split(/\s+/).length > MAX_QUOTE_WORDS) return 'quote'
  return {
    novelty,
    kind: known,
    value,
    extras,
    source: Number(at[1]),
    paragraph: Number(at[2]),
    quote,
  }
}

/** As it was asked for, or else in another form with one reading. */
const readLine = (line: string, only?: number): QuotedClaim | DropReason => {
  const text = line.trim()
  const asked = strictly(text)
  if (typeof asked !== 'string') return asked
  const again = asAsked(text, only)
  return again ? strictly(again) : asked
}

export const parseClaimLine = (line: string): QuotedClaim | null => {
  const read = readLine(line)
  return typeof read === 'string' ? null : read
}

export interface Reading {
  /** The first line; `null` when it was malformed. */
  main: QuotedClaim | null
  claims: QuotedClaim[]
  /** How many lines were dropped, by reason. */
  dropped?: Partial<Record<DropReason, number>>
}

/** @param sources - The numbers of the pages the model was given */
export const parseReading = (
  lines: readonly string[],
  sources: readonly number[] = []
): Reading => {
  const only = sources.length === 1 ? sources[0] : undefined
  const read = lines.slice(0, MAX_CLAIMS).map((line) => readLine(line, only))
  const claims = read.filter((one) => typeof one !== 'string')
  const dropped: Reading['dropped'] = {}
  for (const one of read) {
    if (typeof one === 'string') dropped[one] = (dropped[one] ?? 0) + 1
  }
  const [first] = read
  return { main: claims[0] === first ? (first ?? null) : null, claims, dropped }
}
