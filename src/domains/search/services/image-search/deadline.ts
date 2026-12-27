/**
 * End-to-end time budget (S8) shared by every provider call, proxy retry and
 * DB step of one image search.
 *
 * @module domains/search/services/image-search/deadline
 */

/** Total wall-clock budget of one image search. */
export const IMAGE_SEARCH_BUDGET_MS = 5_000

/** Shared deadline of one search. */
export type Deadline = {
  /** Milliseconds left in the budget (never negative). */
  remaining: () => number
  /** `true` once the budget is spent. */
  expired: () => boolean
  /** Signal aborted when the budget is spent. */
  signal: () => AbortSignal
  /** Resolves to the promise value, or `null` as soon as the budget is spent. */
  race: <T>(promise: Promise<T>) => Promise<T | null>
  /** Clears the timer; call once the search is over. */
  dispose: () => void
}

/** Starts a deadline of `budgetMs` (`clock` is injectable for tests). */
export function createDeadline(
  budgetMs: number,
  clock: () => number = Date.now
): Deadline {
  const startedAt = clock()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), budgetMs)
  const expiry = new Promise<null>((resolve) => {
    controller.signal.addEventListener('abort', () => resolve(null), {
      once: true,
    })
  })
  return {
    remaining: () => Math.max(0, budgetMs - (clock() - startedAt)),
    expired: () => controller.signal.aborted,
    signal: () => controller.signal,
    race: (promise) =>
      controller.signal.aborted
        ? Promise.resolve(null)
        : Promise.race([promise, expiry]),
    dispose: () => clearTimeout(timer),
  }
}

/**
 * Signal for one request: aborts at the provider's own `timeoutMs` or when
 * the optional external signal fires, whichever comes first.
 */
export function capSignal(
  timeoutMs: number,
  external?: AbortSignal
): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs)
  return external ? AbortSignal.any([timeout, external]) : timeout
}

/** `run`, or `null` when it fails or takes longer than `ms`. */
export async function within<T>(
  ms: number,
  run: Promise<T>
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((done) => {
    timer = setTimeout(() => done(null), ms)
  })
  try {
    return await Promise.race([run.catch(() => null), timeout])
  } finally {
    clearTimeout(timer)
  }
}
