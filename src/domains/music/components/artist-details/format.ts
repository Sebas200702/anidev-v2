/**
 * Text helpers of the artist page copy.
 *
 * @module domains/music/components/artist-details/format
 */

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
