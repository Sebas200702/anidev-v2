/**
 * Strict MyAnimeList id parsing for route params.
 *
 * @module domains/anime/utils/parse-mal-id/util
 */

/** Largest id the `integer` (int32) database column can hold. */
export const MAX_MAL_ID = 2_147_483_647

/** Canonical positive integer: no sign, whitespace, decimals or leading zero. */
const MAL_ID_PATTERN = /^[1-9]\d{0,9}$/

/**
 * Parses a route param into a MyAnimeList id.
 *
 * @param rawId - Raw `Astro.params.malId` value
 * @returns The id as a positive int32, or `undefined` when the param is
 * missing, non-canonical (`1e3`, `0x10`, ` 5`, `007`) or out of range
 * @example
 * ```typescript
 * parseMalId('5114') // 5114
 * parseMalId('abc') // undefined
 * ```
 */
export const parseMalId = (rawId: string | undefined): number | undefined => {
  if (!rawId || !MAL_ID_PATTERN.test(rawId)) return undefined
  const malId = Number(rawId)
  return malId <= MAX_MAL_ID ? malId : undefined
}
