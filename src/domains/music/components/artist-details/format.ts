/**
 * Text helpers of the artist page copy.
 *
 * @module domains/music/components/artist-details/format
 */

/** Whole number with thousands separators (`1,204`). */
export const formatNumber = (value: number): string =>
  value.toLocaleString('en-US')

/**
 * Joins the parts that are present.
 *
 * @param parts - Strings; `false`, `undefined` and blanks are dropped
 * @param separator - Joiner (default ` · `)
 */
export const joinParts = (
  parts: (string | false | undefined)[],
  separator = ' · '
): string => parts.filter(Boolean).join(separator)
