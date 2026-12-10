/**
 * Explicit code-point ordering for `Array#sort`.
 *
 * @module shared/utils/string/compare-util
 * @remarks
 * Same order as a bare `sort()` (UTF-16 code units), spelled out so canonical
 * keys (search URLs, cache keys) never depend on the runtime's locale, which
 * `localeCompare` would.
 */

/**
 * Compares two values by their string form, code point by code point.
 *
 * @example
 * ['b', 'a'].sort(compareCodePoints) // ['a', 'b']
 */
export const compareCodePoints = (left: unknown, right: unknown): number => {
  const [a, b] = [String(left), String(right)]
  if (a === b) return 0
  return a < b ? -1 : 1
}
