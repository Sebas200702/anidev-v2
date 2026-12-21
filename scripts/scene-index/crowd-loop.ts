/**
 * Idle-safe loop pieces of the crowd verifier: a blocking-pop wait that stays
 * under the shared Redis client's command timeout, and a loop that survives
 * transient errors.
 *
 * @module scripts/scene-index/crowd-loop
 */

/** Margin kept between the blocking wait and the client command timeout. */
const MARGIN_MS = 1_000

/**
 * Whole seconds a `BRPOP` may block without hitting `commandTimeout`.
 *
 * @param commandTimeoutMs - the shared client's command timeout
 */
export const blockSeconds = (commandTimeoutMs: number): number =>
  Math.max(1, Math.floor((commandTimeoutMs - MARGIN_MS) / 1000))

type LoopDeps = {
  step: () => Promise<void>
  isStopped: () => boolean
  sleep: (ms: number) => Promise<void>
  log: (message: string, error: unknown) => void
  backoffMs: number
}

/**
 * Runs `step` until stopped; an error in one iteration is logged and retried
 * after `backoffMs` instead of ending the loop.
 */
export const runLoop = async (d: LoopDeps): Promise<void> => {
  while (!d.isStopped()) {
    try {
      await d.step()
    } catch (e) {
      d.log('crowd loop error (retrying)', e)
      await d.sleep(d.backoffMs)
    }
  }
}
