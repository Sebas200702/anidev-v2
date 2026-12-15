/** Small statistics and timing helpers for the calibration run. */

/** Percentile (nearest-rank) of `values`; `NaN` when empty. */
export const pct = (values: number[], p: number): number => {
  if (values.length === 0) return Number.NaN
  const s = [...values].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]
}

export const median = (values: number[]) => pct(values, 50)

/** Milliseconds a promise-returning task takes. */
export const timed = async <T>(task: () => Promise<T>) => {
  const t0 = performance.now()
  const value = await task()
  return { value, ms: performance.now() - t0 }
}

/** p50 / p95 / max summary of timings in ms. */
export const summarize = (ms: number[]) => ({
  n: ms.length,
  p50: +pct(ms, 50).toFixed(2),
  p95: +pct(ms, 95).toFixed(2),
  max: +Math.max(...ms).toFixed(2),
})

/** Runs `task` over `items` with at most `limit` in flight. */
export const pool = async <T>(
  items: T[],
  limit: number,
  task: (item: T, index: number) => Promise<void>
) => {
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      await task(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
