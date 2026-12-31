/**
 * One claim per line, read strictly: a malformed line is dropped.
 *
 * @module domains/ai/agents/news-author/claim-line
 */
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

const EXTRAS = ['about', 'role', 'artist', 'region', 'relation'] as const
type Extra = (typeof EXTRAS)[number]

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
const MAX_VALUE = 120
const MAX_QUOTE_WORDS = 32
/** Addresses, markup and Markdown: no value holds any. */
const UNSAFE = /https?:|www\.|@|[<>`{}[\]]|\*\*|__/i
const PLACE = /^S(\d{1,2})P(\d{1,2})$/
/** `...|S1P2|"quote"`, the place maybe written as an extra. */
const LAST = /^([^]*?[|;]\s*(?:place=\s*)?S\d{1,2}P\d{1,2})\s*\|\s*"(.+)"$/
/** `...;quote="quote"`, maybe with extras after it. */
const LABELLED = /^([^]*?)[|;]\s*quote=\s*"(.+)"((?:\s*[|;][^"]*)?)$/

/** `new_episode` is new-episode, and `theme-song` theme_song. */
const spelled = (kind: string) => kind.replaceAll('-', '_')
const KINDS = new Map(CLAIM_KINDS.map((kind) => [spelled(kind), kind]))

const isPlain = (text: string, max: number) =>
  text.length > 0 && text.length <= max && !UNSAFE.test(text)

const pairsOf = (field: string) =>
  field
    .split(';')
    .map((pair) => [
      pair.slice(0, pair.indexOf('=')).trim(),
      pair.slice(pair.indexOf('=') + 1).trim(),
    ])

/**
 * A key we do not know is ignored; a bad value of one we do is an error. Of a
 * key given twice the last one counts.
 */
const extrasOf = (pairs: string[][]): QuotedClaim['extras'] | null => {
  const known = pairs.filter(([key]) => EXTRAS.includes(key as Extra))
  return known.every(([, value]) => isPlain(value, MAX_VALUE))
    ? Object.fromEntries(known)
    : null
}

/** The quote goes first: it may hold any mark of the line. */
const quoteOf = (line: string) => {
  const last = LAST.exec(line)
  if (last) return { fields: last[1], quote: last[2] }
  const [, before, quote, after] = LABELLED.exec(line) ?? []
  return quote ? { fields: `${before}${after}`, quote } : null
}

export const parseClaimLine = (line: string): QuotedClaim | null => {
  const found = quoteOf(line.trim())
  if (!found) return null
  const [novelty, kind, value, ...rest] = found.fields
    .split('|')
    .map((field) => field.trim())
  const own = PLACE.test(rest.at(-1) ?? '') ? rest.pop() : undefined
  if (!rest.length) return null
  // Some models part the extras with the field mark.
  const pairs = pairsOf(rest.join(';'))
  const said = pairs.filter(([key]) => key === 'place')
  const at = PLACE.exec(own ?? (said.length === 1 ? said[0][1] : ''))
  const extras = extrasOf(pairs)
  const known = KINDS.get(spelled(kind ?? ''))
  if (!at || !extras || !known) return null
  if (novelty !== 'new' && novelty !== 'background') return null
  if (!isPlain(value, MAX_VALUE)) return null
  const quote = found.quote.replaceAll('\\"', '"')
  if (quote.split(/\s+/).length > MAX_QUOTE_WORDS) return null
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

export interface Reading {
  /** The first line; `null` when it was malformed. */
  main: QuotedClaim | null
  claims: QuotedClaim[]
}

export const parseReading = (lines: readonly string[]): Reading => {
  const [first, ...rest] = lines.slice(0, MAX_CLAIMS).map(parseClaimLine)
  return {
    main: first ?? null,
    claims: [first, ...rest].filter((claim) => !!claim),
  }
}
