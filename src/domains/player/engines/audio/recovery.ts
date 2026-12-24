/**
 * Network recovery of one media element.
 *
 * @module domains/player/engines/audio/recovery
 * @remarks
 * The upstream host throttles bursts of range requests (503), which browsers
 * report as `MediaError` 2 (network) or 4 (source not supported). Instead of
 * going fatal, the element is reloaded after a backoff at the same position,
 * and only a failed third retry is fatal. The attempt counter resets once
 * playback moves past the position of the last failure. A stall (`waiting` /
 * `stalled`) that lasts too long gets a single nudge. All timers die with
 * `dispose()` and a retry is dropped when the element's `src` changed.
 */

import { createStallBudget } from './stall-budget'

/** Waits before each retry; its length is the number of retries. */
export const RETRY_DELAYS_MS = [1000, 2000, 4000] as const

/** A stall this long (not paused) is nudged once. */
export const STALL_NUDGE_MS = 8000

/** Retries of a video: it gives up sooner, the audio is the fallback. */
export const VIDEO_RETRY_DELAYS_MS = [1000, 2000] as const

/** A video stopped this long, at once or in pieces, is given up on. */
export const VIDEO_STALL_GIVE_UP_MS = 12_000

/** Seconds of progress past a failure that count as recovered. */
const PROGRESS_SECONDS = 1

/** `MediaError.code` values worth retrying: NETWORK and SRC_NOT_SUPPORTED. */
const RETRYABLE = new Set([2, 4])

/** Recovery handle bound to one element. */
export interface MediaRecovery {
  /** Reacts to an element `error`; calls `onFatal` when it gives up. */
  handleError(): void
  /** Cancels every pending retry and stall timer and forgets past failures. */
  dispose(): void
}

/** Options of {@link createRecovery}. */
export interface RecoveryOptions {
  /** Whether this element is still the one being played. */
  isLive: () => boolean
  onFatal: () => void
  /** Waits before each retry (defaults to {@link RETRY_DELAYS_MS}). */
  delays?: readonly number[]
  /**
   * Stopped this long, in one stall or adding up those of the last minute, is
   * fatal; unset = a stall is only nudged.
   */
  stallGiveUpMs?: number
}

/** Creates the recovery of `element` and wires its stall/progress events. */
export const createRecovery = (
  element: HTMLMediaElement,
  { isLive, onFatal, delays = RETRY_DELAYS_MS, stallGiveUpMs }: RecoveryOptions
): MediaRecovery => {
  let attempts = 0
  let failedAt = 0
  let retry: ReturnType<typeof setTimeout> | undefined
  let stall: ReturnType<typeof setTimeout> | undefined
  let giveUp: ReturnType<typeof setTimeout> | undefined

  const budget = createStallBudget()
  /** Second the element stopped at, while it is stopped. */
  let stoppedAt: number | undefined

  const clearStall = () => {
    budget.end()
    stoppedAt = undefined
    clearTimeout(stall)
    clearTimeout(giveUp)
    stall = undefined
    giveUp = undefined
  }
  const dispose = () => {
    attempts = 0
    budget.reset()
    clearTimeout(retry)
    retry = undefined
    clearStall()
  }
  const onStall = () => {
    if (stall || element.paused) return
    budget.start()
    stoppedAt ??= element.currentTime
    if (stallGiveUpMs !== undefined && !giveUp)
      giveUp = setTimeout(
        () => {
          clearStall()
          if (element.paused || !isLive()) return
          dispose()
          onFatal()
        },
        Math.max(stallGiveUpMs - budget.spent(), 0)
      )
    stall = setTimeout(() => {
      stall = undefined
      if (element.paused || !isLive()) return
      const { currentTime } = element
      element.currentTime = currentTime
    }, STALL_NUDGE_MS)
  }
  const onProgress = (event: Event) => {
    // The nudge itself reports the same second: that is not moving on.
    if (event.type === 'timeupdate' && element.currentTime === stoppedAt) return
    clearStall()
    if (attempts > 0 && element.currentTime >= failedAt + PROGRESS_SECONDS)
      attempts = 0
  }

  element.addEventListener('waiting', onStall)
  element.addEventListener('stalled', onStall)
  for (const type of ['playing', 'pause', 'canplay', 'timeupdate'])
    element.addEventListener(type, onProgress)

  return {
    dispose,
    handleError() {
      const delay = delays[attempts]
      if (!RETRYABLE.has(element.error?.code ?? 0) || delay === undefined) {
        dispose()
        onFatal()
        return
      }
      attempts += 1
      clearTimeout(retry)
      clearStall()
      const { src } = element
      const time = element.currentTime
      const wasPlaying = !element.paused
      failedAt = time
      retry = setTimeout(() => {
        retry = undefined
        if (element.src !== src || !isLive()) return
        element.load()
        element.currentTime = time
        if (wasPlaying) void element.play().catch(() => {})
      }, delay)
    },
  }
}
