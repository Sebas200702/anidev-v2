/**
 * Runs an async task with a per-attempt timeout and bounded retries.
 *
 * @module domains/player/services/enhance/retry
 */

/** Options of {@link withRetry}. */
export interface RetryOptions {
  /** Extra attempts after the first. */
  retries: number
  /** Longest one attempt may take, in ms. */
  timeoutMs: number
  /** Errors that retrying cannot fix are thrown at once. */
  isFinal?: (error: unknown) => boolean
}

const withTimeout = <T>(task: Promise<T>, timeoutMs: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('enhance attempt timed out')),
      timeoutMs
    )
    task.then(resolve, reject).finally(() => clearTimeout(timer))
  })

/** @throws The error of the last attempt */
export async function withRetry<T>(
  run: () => Promise<T>,
  options: RetryOptions
): Promise<T> {
  let failure: unknown
  for (let attempt = 0; attempt <= options.retries; attempt++) {
    try {
      return await withTimeout(run(), options.timeoutMs)
    } catch (error) {
      if (options.isFinal?.(error)) throw error
      failure = error
    }
  }
  throw failure
}
