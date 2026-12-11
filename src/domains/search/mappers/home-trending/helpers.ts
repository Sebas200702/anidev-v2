/**
 * Formatting helpers shared by the home trending dossier mappers.
 *
 * @module domains/search/mappers/home-trending/helpers
 */
import { SYNOPSIS_CREDIT_PATTERN } from '@anime/utils/anime-feature-view'
import {
  buildSearchPath,
  type SearchType,
  type SearchUrlState,
} from '@search/utils/search-url'
import {
  HOME_TRENDING_FACT_LINE,
  HOME_TRENDING_PARAGRAPH_BREAK,
  HOME_TRENDING_SYNOPSIS_MAX,
} from './constants'
import type { TrendingField } from './types'

const numberFormat = new Intl.NumberFormat('en-US')

/** `value` as display text, or `undefined` when it is empty or zero. */
const toFieldText = (value: string | number | null | undefined) => {
  if (value === null || value === undefined || value === '' || value === 0)
    return undefined
  return typeof value === 'number' ? numberFormat.format(value) : value
}

/** `[{ key, value }]` when `value` is present, else `[]` (for `flatMap`). */
export const createField = (
  key: string,
  value: string | number | null | undefined
): TrendingField[] => {
  const text = toFieldText(value)
  return text === undefined ? [] : [{ key, value: text }]
}

/** Like {@link createField}, flagged to render in the score colour. */
export const createScoreField = (
  key: string,
  value: string | number | null | undefined
): TrendingField[] => {
  const text = toFieldText(value)
  return text === undefined ? [] : [{ key, value: text, isScore: true }]
}

/** Score with two decimals (`8.50`), or `undefined` without one. */
export const formatScore = (score: number | null | undefined) =>
  score ? score.toFixed(2) : undefined

/** `currently_publishing` / `light_novel` → `Currently publishing`. */
export const humanize = (value: string | null | undefined) => {
  if (!value) return undefined
  const text = value.replaceAll('_', ' ')
  return text.length <= 3
    ? text.toUpperCase()
    : text.charAt(0).toUpperCase() + text.slice(1)
}

/** A synopsis without MAL's credit lines (`[Written by MAL Rewrite]`, …). */
export const cleanSynopsis = (text: string | null | undefined) =>
  text?.replace(SYNOPSIS_CREDIT_PATTERN, '').trim() || undefined

/** `text` cut at a word to at most `maxLength` characters, `…` included. */
export const truncateAtWord = (
  text: string,
  maxLength = HOME_TRENDING_SYNOPSIS_MAX
) => {
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).trimEnd()}…`
}

const isFactBlock = (paragraph: string) =>
  paragraph.split('\n').every((line) => HOME_TRENDING_FACT_LINE.test(line))

/**
 * First prose paragraph of a profile (`Label: value` blocks skipped),
 * without credits and cut at a word.
 */
export const getFirstParagraph = (text: string | null | undefined) => {
  const prose = cleanSynopsis(text)
    ?.split(HOME_TRENDING_PARAGRAPH_BREAK)
    .map((paragraph) => paragraph.trim())
    .find((paragraph) => paragraph && !isFactBlock(paragraph))
  return prose ? truncateAtWord(prose) : undefined
}

/**
 * Search of one catalog (for catalogs without detail pages): a text query
 * (`{ q }`) or a facet (`{ producer: [56] }`).
 */
export const buildSearchHref = (
  type: SearchType,
  facets: Partial<Omit<SearchUrlState, 'type'>>
) =>
  buildSearchPath({
    type,
    genre: [],
    status: [],
    format: [],
    page: 1,
    ...facets,
  })
