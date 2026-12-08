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
  const result: Record<string, string | string[]> = {}
  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key)
    result[key] = values.length > 1 ? values : values[0]
  }
  return result
}
