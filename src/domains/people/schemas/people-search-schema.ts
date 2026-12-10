/**
 * Request schemas of the filtered character and staff search.
 *
 * @module domains/people/schemas/people-search-schema
 * @remarks
 * `query` is optional: without it the search browses the whole catalog
 * (most popular first). The minimum length only applies when a query is
 * present; a blank one counts as missing. List filters accept an array or a
 * comma-separated string, so they work straight from a URL.
 */
import { z } from 'zod'
import {
  CHARACTER_SEARCH_ROLES,
  PEOPLE_SEARCH_MAX_LANGUAGES,
  PEOPLE_SEARCH_MIN_LENGTH,
  PEOPLE_SEARCH_SORTS,
  PERSON_SEARCH_KINDS,
  PERSON_SEARCH_MAX_DECADE,
  PERSON_SEARCH_MIN_DECADE,
} from '@people/constants'
import { queryNumber } from '@shared/schemas/query-schema'
import { peoplePagination } from './people-common-schema'

const isBlank = (value: unknown) =>
  value == null || (typeof value === 'string' && value.trim() === '')

/** `'a,b'` / `['a', 'b']` → trimmed, non-empty items; blank → missing. */
const toList = (value: unknown) => {
  if (isBlank(value)) return undefined
  const items = (Array.isArray(value) ? value : [value]).flatMap((item) =>
    typeof item === 'string' ? item.split(',') : [item]
  )
  const cleaned = items
    .map((item) => (typeof item === 'string' ? item.trim() : item))
    .filter((item) => item !== '')
  return cleaned.length ? cleaned : undefined
}

const listParam = <T extends z.ZodType>(item: T, max: number) =>
  z.preprocess(toList, z.array(item).min(1).max(max).optional())

const optionalQuery = z.preprocess(
  (value) => (isBlank(value) ? undefined : value),
  z.string().trim().min(PEOPLE_SEARCH_MIN_LENGTH).max(100).optional()
)

const sortParam = z.preprocess(
  (value) => (isBlank(value) ? undefined : value),
  z.enum(PEOPLE_SEARCH_SORTS).optional()
)

const languageParam = listParam(
  z.string().min(1).max(40),
  PEOPLE_SEARCH_MAX_LANGUAGES
)

/** Paginated character search; every filter is optional. */
export const characterSearchQuerySchema = z.object({
  ...peoplePagination,
  query: optionalQuery,
  role: listParam(
    z.enum(CHARACTER_SEARCH_ROLES),
    CHARACTER_SEARCH_ROLES.length
  ),
  language: languageParam,
  sort: sortParam,
})

/** Paginated staff search; every filter is optional. */
export const personSearchQuerySchema = z.object({
  ...peoplePagination,
  query: optionalQuery,
  kind: z.preprocess(
    (value) => (isBlank(value) ? undefined : value),
    z.enum(PERSON_SEARCH_KINDS).optional()
  ),
  language: languageParam,
  decade: queryNumber(
    z.coerce
      .number()
      .int()
      .min(PERSON_SEARCH_MIN_DECADE)
      .max(PERSON_SEARCH_MAX_DECADE)
      .multipleOf(10)
      .optional()
  ),
  sort: sortParam,
})
