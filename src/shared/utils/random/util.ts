/**
 * Seedable random helpers for request-time variety (home shelves, carousel).
 *
 * @module shared/utils/random/util
 * @remarks
 * Every helper takes the uniform source as a parameter (default
 * `Math.random`), so callers stay pure and tests pass a fixed sequence.
 */

/** Source of uniform numbers in `[0, 1)`, like `Math.random`. */
export type RandomSource = () => number

/**
 * Picks one element of a non-empty list.
 *
 * @example
 * ```typescript
 * pickOne(['OP', 'ED'], () => 0.7) // 'ED'
 * ```
 */
export const pickOne = <T>(
  list: readonly T[],
  random: RandomSource = Math.random
): T => list[Math.min(Math.floor(random() * list.length), list.length - 1)]

/**
 * Returns a shuffled copy (Fisher–Yates); never mutates `list`.
 */
export const shuffle = <T>(
  list: readonly T[],
  random: RandomSource = Math.random
): T[] => {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.min(Math.floor(random() * (i + 1)), i)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Takes `count` distinct items at random, keeping the pool's order.
 *
 * @remarks
 * Partial Fisher–Yates over the indexes, sorted back, so a popularity-ordered
 * pool still reads best first. Returns a copy of the pool when it is not
 * larger than `count`.
 */
export const sampleInOrder = <T>(
  pool: readonly T[],
  count: number,
  random: RandomSource = Math.random
): T[] => {
  if (pool.length <= count) return [...pool]

  const indexes = pool.map((_, index) => index)
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (indexes.length - i))
    ;[indexes[i], indexes[j]] = [indexes[j], indexes[i]]
  }
  return indexes
    .slice(0, count)
    .toSorted((a, b) => a - b)
    .map((index) => pool[index])
}
