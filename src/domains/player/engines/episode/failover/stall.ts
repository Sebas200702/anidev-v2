/**
 * What counts as a failed candidate source of the episode player.
 *
 * @module domains/player/engines/episode/failover/stall
 * @remarks
 * A request aborted at the network layer never produces an HTTP status: hls.js
 * keeps retrying and the media element may stay silent. A startup stall (no
 * duration, no frame within {@link STARTUP_STALL_TIMEOUT_MS}) is therefore a
 * failure too. Once the media loaded, buffering mid-play is never one.
 */
import {
  browserLifecycleEnv,
  isPageHidden,
  type PageLifecycleEnv,
  watchPageLifecycle,
} from './page-lifecycle'

/** Time a source gets to load its first data before it counts as failed. */
export const STARTUP_STALL_TIMEOUT_MS = 15_000

interface PlaybackErrorLike {
  fatal?: boolean
  code?: number
  type?: string
}

/**
 * @param error - The Video.js store error (media element or hls.js)
 * @returns `false` for no error and for hls.js non-fatal errors (its own
 * recovery handles them); `true` for everything else: fatal hls.js errors
 * (network included) and media element errors such as `MEDIA_ERR_NETWORK` or
 * `MEDIA_ERR_SRC_NOT_SUPPORTED`
 */
export const isFatalPlaybackError = (
  error: PlaybackErrorLike | null | undefined
): boolean => {
  if (!error) return false
  if (error.fatal === false) return false
  return true
}

export interface StartupStallWatch {
  /** The media loaded: the watch can never fire anymore. */
  markLoaded: () => void
  /** Cancels the watch (unmount). */
  dispose: () => void
}

/** Options of {@link createStartupStallWatch}. */
export interface StallWatchOptions {
  /** Tab lifecycle; defaults to the browser's document and window. */
  env?: PageLifecycleEnv
  /**
   * The tab came back (or the page was restored) before the media loaded:
   * reload the same source. The stall budget starts over.
   */
  onResume?: () => void
}

/**
 * Calls `onStall` once if `markLoaded` is not called in time. Time only
 * counts while the tab is visible: a hidden tab never fails a source, and on
 * return `onResume` reloads it with a fresh budget.
 *
 * @param onStall - Reports the candidate as failed
 * @param timeoutMs - Defaults to {@link STARTUP_STALL_TIMEOUT_MS}
 */
export const createStartupStallWatch = (
  onStall: () => void,
  timeoutMs: number = STARTUP_STALL_TIMEOUT_MS,
  { env = browserLifecycleEnv(), onResume }: StallWatchOptions = {}
): StartupStallWatch => {
  let timer: ReturnType<typeof setTimeout> | undefined
  let isDone = false
  let wasAway = isPageHidden(env)
  const stopTimer = () => {
    clearTimeout(timer)
    timer = undefined
  }
  const startTimer = () => {
    stopTimer()
    timer = setTimeout(onStall, timeoutMs)
  }
  const stopLifecycle = watchPageLifecycle(env, {
    onHidden() {
      wasAway = true
      stopTimer()
    },
    onReturn() {
      if (isDone) return
      // Only one return per absence reloads: `resume`, `pageshow` and
      // `visibilitychange` can all fire for the same one, and none counts
      // when the tab never went away.
      if (!wasAway) return
      wasAway = false
      // The budget restarts first: a throwing reload must not disarm failover.
      startTimer()
      try {
        onResume?.()
      } catch {
        // The watch stays armed: the stall below still fails the source over.
      }
    },
  })
  if (!wasAway) startTimer()
  const stop = () => {
    isDone = true
    stopTimer()
    stopLifecycle()
  }
  return { markLoaded: stop, dispose: stop }
}
