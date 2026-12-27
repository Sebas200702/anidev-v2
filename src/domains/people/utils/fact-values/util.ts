/**
 * Display form of the values of one fact kind. Stored rows stay as written.
 *
 * @module domains/people/utils/fact-values/util
 */
import {
  DROPPED,
  GENRES,
  INSTRUMENTS,
  KEEPS_MUSIC,
  OCCUPATION_GROUPS,
  OCCUPATIONS,
  REDUNDANT,
} from './tables'

/** Kinds that hold common words; the others hold names, never recased. */
const WORDS = new Set([
  'occupation',
  'genre',
  'instrument',
  'species',
  'hobby',
  'like',
  'dislike',
  'award',
])
/** Kinds where `Ken Production` and `kenproduction` are one company. */
const COMPANIES = new Set(['agency', 'label'])
const COMPANY_SUFFIX = /,?\s+(Co\.,\s*Ltd|Inc|Ltd|LLC)\.?$/i

export const sentenceCase = (text: string): string =>
  /^\p{Ll}+(?![\p{L}])/u.test(text)
    ? text[0].toUpperCase() + text.slice(1)
    : text

const tidy = (text: string): string => {
  const trimmed = text.replace(/[\s,;]+$/, '')
  return trimmed.split('"').length % 2 === 0
    ? trimmed.replaceAll('"', '').trim()
    : trimmed
}

const word = (kind: string, raw: string): string => {
  const key = raw.toLowerCase()
  if (kind === 'occupation') return OCCUPATIONS[key] ?? raw
  if (kind === 'instrument') return INSTRUMENTS[key] ?? raw
  if (kind !== 'genre') return raw
  if (GENRES[key]) return GENRES[key]
  return KEEPS_MUSIC.has(key) ? raw : raw.replace(/ music$/i, '')
}

const display = (kind: string, raw: string): string => {
  const text = word(kind, tidy(raw))
  if (COMPANIES.has(kind)) return text.replace(COMPANY_SUFFIX, '')
  return WORDS.has(kind) ? sentenceCase(text) : text
}

const identity = (kind: string, text: string): string => {
  const key = text.toLowerCase()
  return COMPANIES.has(kind) ? key.replace(/[^\p{L}\p{N}]/gu, '') : key
}

/** How readable a spelling is: spaced, then mixed case. */
const score = (text: string): number =>
  (text.includes(' ') ? 2 : 0) + (/\p{Lu}\p{Ll}/u.test(text) ? 1 : 0)

const ORDER = OCCUPATION_GROUPS.flat()

/** Position in the relevance order; an unlisted value goes after all. */
const rank = (value: string): number => {
  const found = ORDER.indexOf(value.toLowerCase())
  return found < 0 ? ORDER.length : found
}

/** Reworded, deduplicated and, for occupations, ordered by relevance. */
export const normaliseFactValues = (
  kind: string,
  values: string[]
): string[] => {
  const kept = new Map<string, string>()
  for (const raw of values) {
    if (DROPPED[kind]?.includes(raw.toLowerCase())) continue
    const text = display(kind, raw)
    const key = identity(kind, text)
    const previous = kept.get(key)
    const better =
      COMPANIES.has(kind) && previous && score(text) > score(previous)
    if (!previous || better) kept.set(key, text)
  }
  const listed = [...kept.values()].filter(
    (value) => !REDUNDANT[value.toLowerCase()]?.some((other) => kept.has(other))
  )
  return kind === 'occupation'
    ? listed.sort((a, b) => rank(a) - rank(b))
    : listed
}

/** Occupations a page shows before `+N more`. */
const OCCUPATION_LIMIT = 4
const LIST_LIMIT = 8

/** Values of a kind an information row prints. */
export const factLimit = (kind: string): number =>
  kind === 'occupation' ? OCCUPATION_LIMIT : LIST_LIMIT
