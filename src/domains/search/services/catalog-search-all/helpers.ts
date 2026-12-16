/**
 * Bounded-concurrency settling of async tasks.
 *
 * @module domains/search/services/catalog-search-all/helpers
 */

/**
 * Runs `task` over `items` with at most `concurrency` in flight and settles
 * every one, like `Promise.allSettled`.
 *
 * @param items - Inputs, settled in their own order
 * @param concurrency - Most tasks running at once (≥ 1)
 * @param task - Async work per input
 * @returns One settled result per input, in input order
 */
export const settleWithConcurrency = async <Item, Result>(
  items: readonly Item[],
  concurrency: number,
  task: (item: Item) => Promise<Result>
): Promise<PromiseSettledResult<Result>[]> => {
  const results: PromiseSettledResult<Result>[] = new Array(items.length)
  let next = 0
  // Recursive rather than a loop: each worker claims the next index when its
  // current task settles, so at most `concurrency` tasks are in flight.
  const worker = async (): Promise<void> => {
    if (next >= items.length) return
    const index = next++
    try {
      results[index] = {
        status: 'fulfilled',
        value: await task(items[index]),
      }
    } catch (reason) {
      results[index] = { status: 'rejected', reason }
    }
    return worker()
  }
  const workers = Math.max(1, Math.min(concurrency, items.length))
  await Promise.all(Array.from({ length: workers }, worker))
  return results
}
