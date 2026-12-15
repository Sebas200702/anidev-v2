/** Small statistics helpers of the baseline report. */

/** Nearest-rank percentile; 0 when empty. */
export const percentile = (values: number[], p: number): number => {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]
}

/** `a / b` as a whole-number percentage string, `-` when `b` is 0. */
export const pct = (a: number, b: number): string =>
  b === 0 ? '-' : `${Math.round((100 * a) / b)}%`

/** Runs `task` over `items` with at most `limit` in flight, keeping order. */
export const pool = async <T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>
): Promise<R[]> => {
  const out: R[] = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const at = next++
      out[at] = await task(items[at])
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, limit) }, worker))
  return out
}
