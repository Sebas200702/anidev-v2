/**
 * What counts as a failed candidate source of the episode player.
 *
 * @module anime/components/videojs-episode-player/playback-failure
 * @remarks
 * A request aborted at the network layer never produces an HTTP status: hls.js
 * keeps retrying and the media element may stay silent. A startup stall (no
 * duration, no frame within {@link STARTUP_STALL_TIMEOUT_MS}) is therefore a
 * failure too. Once the media loaded, buffering mid-play is never one.
 */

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

/**
 * Calls `onStall` once if `markLoaded` is not called in time.
 *
 * @param onStall - Reports the candidate as failed
 * @param timeoutMs - Defaults to {@link STARTUP_STALL_TIMEOUT_MS}
 */
export const createStartupStallWatch = (
  onStall: () => void,
  timeoutMs: number = STARTUP_STALL_TIMEOUT_MS
): StartupStallWatch => {
  const timer = setTimeout(onStall, timeoutMs)
  const stop = () => clearTimeout(timer)
  return { markLoaded: stop, dispose: stop }
}
