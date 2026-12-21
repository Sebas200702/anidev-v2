/**
 * Frames whose pHash+dHash recur in several anime (shared OP/ED, recaps,
 * logos, black cards): they match any query of that look, so they cannot
 * identify an anime.
 *
 * @module lib/scene-fingerprint/shared-frames
 *
 * @remarks
 * Exact multi-index hashing: the 128 combined bits are cut in eight 16-bit
 * bands; two rows within Hamming distance `radius <= 7` must agree on at
 * least one band (pigeonhole), so only rows that share a band value are
 * compared, instead of all pairs.
 */

/** Hash columns of an index plus the anime (group) of each row. */
export interface FrameHashColumns {
  group: Uint32Array
  phashHi: Uint32Array
  phashLo: Uint32Array
  dhashHi: Uint32Array
  dhashLo: Uint32Array
}

export interface SharedFrameOptions {
  /** Combined pHash+dHash Hamming radius, 0-7. */
  radius: number
  /** A row is shared when at least this many distinct anime (itself included) lie within the radius. */
  minGroups?: number
}

const BANDS = 8
const MAX_RADIUS = BANDS - 1

const popcount = (v: number): number => {
  let x = v - ((v >>> 1) & 0x55555555)
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333)
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}

/** Rows of `0..n-1` ordered by the value of `band`, with bucket starts. */
const bucketize = (
  n: number,
  band: (r: number) => number
): { order: Uint32Array; start: Uint32Array } => {
  const start = new Uint32Array(65537)
  const value = new Uint16Array(n)
  for (let r = 0; r < n; r++) {
    value[r] = band(r)
    start[value[r] + 1]++
  }
  for (let v = 0; v < 65536; v++) start[v + 1] += start[v]
  const fill = start.slice(0, 65536)
  const order = new Uint32Array(n)
  for (let r = 0; r < n; r++) order[fill[value[r]]++] = r
  return { order, start }
}

/**
 * Flags (1) the rows shared across anime; 0 otherwise.
 *
 * @throws {Error} When `radius` is outside 0-7
 */
export const flagSharedFrames = (
  c: FrameHashColumns,
  { radius, minGroups = 2 }: SharedFrameOptions
): Uint8Array => {
  if (!Number.isInteger(radius) || radius < 0 || radius > MAX_RADIUS)
    throw new Error(`radius must be an integer in 0-${MAX_RADIUS}`)
  const n = c.group.length
  const flags = new Uint8Array(n)
  const words = [c.phashHi, c.phashLo, c.dhashHi, c.dhashLo]
  const seen = new Map<number, Set<number>>()
  const near = (a: number, b: number): boolean => {
    let d = 0
    for (const w of words) d += popcount((w[a] ^ w[b]) >>> 0)
    return d <= radius
  }
  const link = (a: number, b: number) => {
    if (minGroups <= 2) {
      flags[a] = 1
      flags[b] = 1
      return
    }
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const s = seen.get(x) ?? new Set<number>([c.group[x]])
      s.add(c.group[y])
      seen.set(x, s)
      if (s.size >= minGroups) flags[x] = 1
    }
  }
  for (let band = 0; band < BANDS; band++) {
    const w = words[band >> 1]
    const shift = band & 1 ? 16 : 0
    const { order, start } = bucketize(n, (r) => (w[r] >>> shift) & 0xffff)
    for (let v = 0; v < 65536; v++)
      for (let i = start[v]; i < start[v + 1]; i++)
        for (let j = i + 1; j < start[v + 1]; j++) {
          const a = order[i]
          const b = order[j]
          if (c.group[a] === c.group[b]) continue
          if (minGroups <= 2 && flags[a] && flags[b]) continue
          if (near(a, b)) link(a, b)
        }
  }
  return flags
}
