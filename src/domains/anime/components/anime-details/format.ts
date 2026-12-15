/**
 * Formatting rules shared by the detail-page sections.
 *
 * @module domains/anime/components/anime-details/format
 * @remarks
 * The catalog uses `'Unknown'`, `''` and `0` as "no data" markers; every
 * section hides those instead of printing them.
 */

const UNKNOWN_MARKER = 'unknown'

/**
 * Whether a catalog value carries real information.
 *
 * @param value - Raw string or number from the DTO
 * @returns `false` for `null`/`undefined`, blank strings, `'Unknown'` and `0`
 *
 * @example
 * ```typescript
 * isKnownValue('Unknown') // false
 * isKnownValue(26) // true
 * ```
 */
export const isKnownValue = (
  value: string | number | null | undefined
): value is string | number => {
  if (value == null) return false
  if (typeof value === 'number') return value > 0
  const trimmed = value.trim()
  return trimmed !== '' && trimmed.toLowerCase() !== UNKNOWN_MARKER
}

/**
 * Formats a season and year as `Spring 1998`.
 *
 * @param season - Lowercase season (`spring`) or an unknown marker
 * @param year - Release year, `0` when unknown
 * @returns `Season YYYY`, the bare season or year, or `undefined` when both
 * are unknown
 */
export const formatSeasonYear = (
  season: string | null,
  year: number
): string | undefined => {
  const hasSeason = isKnownValue(season)
  const parts = [
    hasSeason ? season.charAt(0).toUpperCase() + season.slice(1) : undefined,
    isKnownValue(year) ? String(year) : undefined,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : undefined
}
