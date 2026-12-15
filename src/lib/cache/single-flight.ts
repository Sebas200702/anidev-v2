/**
 * In-process request coalescing.
 *
 * @module lib/cache/single-flight
 * @remarks
 * Concurrent callers asking for the same key share one in-flight promise
 * (resolve and reject alike). The key is released as soon as it settles, so
 * nothing is retained: later callers run `fn` again.
 */

const inFlight = new Map<string, Promise<unknown>>()

/**
 * Runs `fn` once per key while it is in flight.
 *
 * @typeParam T - Resolved value type
 * @param key - Identity of the work to coalesce
 * @param fn - Work to run; invoked only by the first caller of a key
 * @returns The shared promise of the in-flight run
 * @example
 * ```typescript
 * const image = await singleFlight(cacheKey, () => optimizeOnce())
 * ```
 */
export const singleFlight = <T>(
  key: string,
  fn: () => Promise<T>
): Promise<T> => {
  const existing = inFlight.get(key)
  if (existing) return existing as Promise<T>

  const flight = (async () => fn())().finally(() => {
    inFlight.delete(key)
  })
  inFlight.set(key, flight)
  return flight
}
