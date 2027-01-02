/**
 * Type guards shared by the `/api/manga` payload validators.
 *
 * @module domains/player/manga-sources/api/guards
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

export const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string')

export const isOptionalNullableNumber = (
  value: unknown
): value is number | null | undefined =>
  value === undefined || value === null || isFiniteNumber(value)

export const isOptionalNullableString = (
  value: unknown
): value is string | null | undefined =>
  value === undefined || value === null || typeof value === 'string'

/** A listed chapter the language has no source for. */
export const isMissingChapter = (value: unknown): boolean =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  isFiniteNumber(value.number) &&
  (value.title === null || typeof value.title === 'string') &&
  isOptionalNullableNumber(value.volume)
