/**
 * Throttled watch-progress tracker for `/api/user/watch-progress`.
 *
 * @module domains/player/engines/episode/progress/tracker
 */
import { ensureSession } from '@utils/ensure-session'
import { markUnauthorized } from './auth-state'
import {
  buildWatchProgressPayload,
  type FetchLike,
  type WatchProgressSettings,
  saveWatchProgress,
  WATCH_PROGRESS_INTERVAL_MS,
} from './payload'
import { readStoredProgressSettings } from './stored-settings'

export type { FetchLike } from './payload'

export interface ProgressTrackerOptions {
  malId: number
  episodeId?: number
  episodeNumber: number
  intervalMs?: number
  now?: () => number
  fetchImpl?: FetchLike
  /** The chosen settings sent with each save; the stored ones by default. */
  readSettings?: () => WatchProgressSettings
}

export interface ProgressTracker {
  onTimeUpdate: (currentTime: number, duration: number) => Promise<void>
  onPause: (currentTime: number, duration: number) => Promise<void>
  onEnded: (currentTime: number, duration: number) => Promise<void>
}

export function createProgressTracker(
  options: ProgressTrackerOptions
): ProgressTracker {
  const intervalMs = options.intervalMs ?? WATCH_PROGRESS_INTERVAL_MS
  const now = options.now ?? Date.now
  const fetchImpl = options.fetchImpl ?? fetch
  const readSettings = options.readSettings ?? readStoredProgressSettings

  let lastSavedAt = Number.NEGATIVE_INFINITY
  let lastSavedSeconds = -1
  // Anonymous viewers get 401/403 once; stop sending so the browser console
  // and the network are not flooded with a failing request every interval.
  let rejected = false

  async function persist(
    currentTime: number,
    duration: number,
    force: boolean
  ): Promise<void> {
    const payload = buildWatchProgressPayload({
      malId: options.malId,
      episodeId: options.episodeId,
      episodeNumber: options.episodeNumber,
      currentTime,
      duration,
    })
    if (!payload || rejected) return

    Object.assign(payload, readSettings())

    const timestamp = now()
    if (!force) {
      if (timestamp - lastSavedAt < intervalMs) return
      if (payload.progressSeconds === lastSavedSeconds) return
    }

    // A visitor's first write creates their guest session; a refusal keeps
    // the progress local-only and is not retried in a loop (ensureSession).
    if (!(await ensureSession())) return

    lastSavedAt = timestamp
    lastSavedSeconds = payload.progressSeconds
    const result = await saveWatchProgress(payload, fetchImpl)
    if (result.ignored && result.status !== null) rejected = true
    if (result.status === 401) markUnauthorized()
  }

  return {
    onTimeUpdate: (currentTime, duration) =>
      persist(currentTime, duration, false),
    onPause: (currentTime, duration) => persist(currentTime, duration, true),
    onEnded: (currentTime, duration) =>
      persist(
        Number.isFinite(duration) && duration > 0 ? duration : currentTime,
        duration,
        true
      ),
  }
}
