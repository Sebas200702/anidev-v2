/**
 * Small value converters of the catalog request mapper.
 *
 * @module domains/search/mappers/catalog-request/helpers
 */

/** Copy of `record` without its `undefined` fields (stable cache keys). */
export const compactRecord = <T extends object>(record: T): T =>
  Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined)
  ) as T

/** `a,b` for a non-empty list, otherwise `undefined`. */
export const joinList = (
  values: readonly (string | number)[] | undefined
): string | undefined => (values?.length ? values.join(',') : undefined)

/** The list when non-empty, otherwise `undefined`. */
export const listOrUndefined = <T>(
  values: readonly T[] | undefined
): T[] | undefined => (values?.length ? [...values] : undefined)

/** The only value of a one-element list; `undefined` for none or several. */
export const getSingleValue = <T>(
  values: readonly T[] | undefined
): T | undefined => (values?.length === 1 ? values[0] : undefined)

/** `undefined` for the default `relevance` sort, the field otherwise. */
export const getExplicitSort = <T extends string>(
  sort: string | undefined
): T | undefined => (sort && sort !== 'relevance' ? (sort as T) : undefined)

/** `main` → `Main`, `voice-actor` stays as is. */
export const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1)

/** `OP` / `ED` from the single `format` value of a music search. */
export const themeType = (format: readonly string[]) =>
  getSingleValue(format)?.toUpperCase() as 'OP' | 'ED' | undefined
