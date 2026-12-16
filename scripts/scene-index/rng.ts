/**
 * Small seeded PRNG so the pilot selection is reproducible.
 *
 * @module scripts/scene-index/rng
 */

/** mulberry32 seeded from a number and a string label. */
export const rng = (seed: number, label: string): (() => number) => {
  let h = 2166136261 ^ seed
  for (const c of label) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Uniform in `[0.05, 0.95]`: avoids intros and credits at the extremes. */
export const tFraction = (next: () => number): number =>
  Math.round((0.05 + next() * 0.9) * 10000) / 10000
