/**
 * Converts URL search params into a plain object without losing repeats.
 *
 * @module shared/http/search-params-util
 */

/**
 * Builds `{ key: string }` for single keys and `{ key: string[] }` for keys
 * that appear more than once (`?genre=A&genre=B`), unlike
 * `Object.fromEntries(searchParams.entries())`, which keeps only the last.
 */
export const searchParamsToObject = (
  searchParams: URLSearchParams
): Record<string, string | string[]> => {
  // `fromEntries` defines own properties, so a `__proto__` param stays a key
  // instead of replacing the object's prototype.
  return Object.fromEntries(
    [...new Set(searchParams.keys())].map((key) => {
      const values = searchParams.getAll(key)
      return [key, values.length > 1 ? values : values[0]]
    })
  )
}
