/**
 * Strictly ordered async mapping.
 *
 * @module shared/utils/sequential/util
 */

/**
 * Runs `task` over `items` one at a time, in order, starting each only after
 * the previous one resolved.
 *
 * @remarks Built on a promise chain rather than a loop so no `await` sits in
 * a loop body. The first rejection stops the chain: later items never start.
 * @param items - Inputs, processed in their own order
 * @param task - Async work per input
 * @returns One result per input, in input order
 * @throws Whatever the first failing `task` rejected with
 */
export const mapSequentially = <Item, Result>(
  items: readonly Item[],
  task: (item: Item, index: number) => Promise<Result>
): Promise<Result[]> =>
  items.reduce<Promise<Result[]>>(async (previous, item, index) => {
    const results = await previous
    results.push(await task(item, index))
    return results
  }, Promise.resolve([]))
