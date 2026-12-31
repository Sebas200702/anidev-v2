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

const isPlain = (text: string, max: number) =>
  text.length > 0 && text.length <= max && !UNSAFE.test(text)

/** A key we do not know is ignored; a bad value of one we do is an error. */
const extrasOf = (field: string): QuotedClaim['extras'] | null => {
  const known = field
    .split(';')
    .map((pair) => [
      pair.slice(0, pair.indexOf('=')).trim(),
      pair.slice(pair.indexOf('=') + 1).trim(),
    ])
    .filter(([key]) => EXTRAS.includes(key as Extra))
  return known.every(([, value]) => isPlain(value, MAX_VALUE))
    ? Object.fromEntries(known)
    : null
}

export const parseClaimLine = (line: string): QuotedClaim | null => {
  const fields = line.split('|').map((field) => field.trim())
  if (fields.length < 6) return null
  const [novelty, kind, value, ...rest] = fields
  const [place, quoted] = rest.splice(-2)
  // Some models part the extras with the field mark.
  const extra = rest.join(';')
  const at = PLACE.exec(place)
  const extras = extrasOf(extra)
  const quote = /^"(.+)"$/.exec(quoted)?.[1].replaceAll('\\"', '"')
  if (!at || !extras || !quote) return null
  if (novelty !== 'new' && novelty !== 'background') return null
  if (!CLAIM_KINDS.includes(kind as ClaimKind)) return null
  if (!isPlain(value, MAX_VALUE)) return null
  if (quote.split(/\s+/).length > MAX_QUOTE_WORDS) return null
  return {
    novelty,
    kind: kind as ClaimKind,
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
