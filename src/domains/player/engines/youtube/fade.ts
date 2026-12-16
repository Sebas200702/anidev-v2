/**
 * Stepped volume fade.
 *
 * @module domains/player/engines/youtube/fade
 */
import { FADE_STEP_MS } from './constants'

/**
 * Calls `apply` with interpolated volumes from `from` to `to`.
 *
 * @returns A function that cancels the fade where it stands.
 */
export const startFade = (
  from: number,
  to: number,
  durationMs: number,
  apply: (volume: number) => void
): (() => void) => {
  const steps = Math.max(Math.round(durationMs / FADE_STEP_MS), 1)
  let step = 0
  const timer = setInterval(() => {
    step += 1
    apply(from + ((to - from) * step) / steps)
    if (step >= steps) clearInterval(timer)
  }, FADE_STEP_MS)
  return () => clearInterval(timer)
}
