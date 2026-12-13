/**
 * Deterministic shuffle (mulberry32 PRNG + Fisher-Yates).
 *
 * @module domains/player/utils/seeded-shuffle/util
 * @remarks
 * The same seed yields the same permutation on every client, which is what
 * lets party mode share a shuffled order by sending only the seed.
 */

/**
 * Creates a mulberry32 pseudo-random generator.
 *
 * @param seed - Any 32-bit integer; it is coerced with `>>> 0`.
 * @returns A function returning floats in `[0, 1)`.
 */
export const createMulberry32 = (seed: number): (() => number) => {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Returns a seeded permutation of `list` without mutating it.
 *
 * @param list - Elements to shuffle.
 * @param seed - Seed for the PRNG.
 * @param pinnedHead - Optional element kept first (the current item); ignored
 * when it is not in `list`.
 * @example
 * seededShuffle(['a', 'b', 'c'], 42, 'b') // ['b', ...two others]
 */
export const seededShuffle = <T>(
  list: readonly T[],
  seed: number,
  pinnedHead?: T
): T[] => {
  const hasHead = pinnedHead !== undefined && list.includes(pinnedHead)
  const rest = hasHead
    ? list.filter((entry) => entry !== pinnedHead)
    : [...list]
  const random = createMulberry32(seed)
  for (let index = rest.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[rest[index], rest[swapIndex]] = [rest[swapIndex], rest[index]]
  }
  return hasHead ? [pinnedHead as T, ...rest] : rest
}
