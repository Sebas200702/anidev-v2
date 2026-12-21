/**
 * Value parsers of the composed search-URL codec, one per segment shape.
 *
 * @module domains/search/utils/search-url/values
 */
import { MAX_UPCOMING_YEARS, PRODUCER_ID_MAX } from '@anime/constants'
import {
  SEARCH_MAX_FACET_VALUES,
  SEARCH_MAX_MIN_COUNT,
  SEARCH_MAX_PAGE,
  SEARCH_MIN_DECADE,
  SEARCH_QUERY_MAX_LENGTH,
} from '@search/constants'
import { imageSearchModeSchema } from '@search/schemas/image-search-schema'
import { normalizeFacet, slugify } from './slug'

/** Type guard: `value` is one of `list`. */
export const isOneOf = <T extends string>(
  list: readonly T[],
  value: string
): value is T => (list as readonly string[]).includes(value)

/** Splits `key-value` on the first hyphen; keys never contain one. */
export const splitSegment = (segment: string): [string, string] | null => {
  const index = segment.indexOf('-')
  if (index < 1) return null
  return [segment.slice(0, index), segment.slice(index + 1)]
}

/** `a+b` slug list, normalized; `null` when empty or too long. */
export const parseFacet = (value: string): string[] | null => {
  const parts = normalizeFacet(value.split('+'))
  if (!parts.length || parts.length > SEARCH_MAX_FACET_VALUES) return null
  return parts
}

/** `1+2` MAL id list, sorted and deduped; `null` when invalid. */
export const parseIds = (value: string): number[] | null => {
  const ids = [...new Set(value.split('+'))]
  if (!ids.length || ids.length > SEARCH_MAX_FACET_VALUES) return null
  const numbers = ids.map((id) =>
    /^[1-9]\d{0,9}$/.test(id) ? Number(id) : Number.NaN
  )
  return numbers.every((id) => id <= PRODUCER_ID_MAX)
    ? numbers.sort((a, b) => a - b)
    : null
}

/** Unsigned integer within `[min, max]`; `null` otherwise. */
const parseInteger = (value: string, min: number, max: number) => {
  if (!/^\d{1,5}$/.test(value)) return null
  const number = Number(value)
  return number >= min && number <= max ? number : null
}

/** Percent-decodes one path segment; a malformed escape is kept as typed. */
const decodeSegment = (value: string): string => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** Free text from its slug; `null` when empty or too long. */
export const parseQuery = (value: string): string | null => {
  const slug = slugify(decodeSegment(value))
  if (!slug) return null
  const q = slug.replaceAll('-', ' ')
  return q.length > SEARCH_QUERY_MAX_LENGTH ? null : q
}

const IMAGE_ID_RE = /^([a-z_]+)-[0-9a-f]{64}$/

/** Image result id (`<mode>-<64 hex>`) as is; `null` when malformed. */
export const parseImageId = (value: string): string | null => {
  const match = IMAGE_ID_RE.exec(value)
  return match && imageSearchModeSchema.safeParse(match[1]).success
    ? value
    : null
}

/** Release/birth year, up to a few years ahead. */
export const parseYear = (value: string) =>
  parseInteger(value, 1900, new Date().getFullYear() + MAX_UPCOMING_YEARS)

/** First year of a decade (`1990`), no later than the current one. */
export const parseDecade = (value: string) => {
  const decade = parseInteger(
    value,
    SEARCH_MIN_DECADE,
    new Date().getFullYear()
  )
  return decade !== null && decade % 10 === 0 ? decade : null
}

/** Minimum score `0`–`10`, one decimal at most. */
export const parseScore = (value: string) => {
  if (!/^\d{1,2}(\.\d)?$/.test(value)) return null
  const score = Number(value)
  return score > 10 ? null : score
}

/** Minimum titles/songs, `1`–{@link SEARCH_MAX_MIN_COUNT}. */
export const parseMinCount = (value: string) =>
  parseInteger(value, 1, SEARCH_MAX_MIN_COUNT)

/** Page number, `1`–{@link SEARCH_MAX_PAGE}. */
export const parsePage = (value: string) =>
  parseInteger(value, 1, SEARCH_MAX_PAGE)
