/**
 * @module domains/ai/tools/define-tool/until-aborted
 */

/** The work, or the reason of the signal when that comes first. */
export const untilAborted = <T>(work: Promise<T>, signal: AbortSignal) =>
  new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason)
    // Attached first: a late failure of abandoned work is still handled.
    work
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', abort))
    if (signal.aborted) return abort()
    signal.addEventListener('abort', abort, { once: true })
  })
