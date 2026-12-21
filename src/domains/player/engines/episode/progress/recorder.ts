/**
 * Progress recorder of one episode: account, local fallback and page exit.
 *
 * @module domains/player/engines/episode/progress/recorder
 * @remarks
 * Wraps the throttled server tracker and mirrors positions into the local
 * fallback (every few seconds, on pause and on end), so anonymous viewers
 * resume too. `flush` is the `pagehide` path: a beacon to the same endpoint
 * (the `POST` alias of the `PUT` route).
 */
import { canSyncProgress, canUploadProgress } from './auth-state'
import { writeLocalProgress } from './local'
import { buildWatchProgressPayload, WATCH_PROGRESS_ENDPOINT } from './payload'
import { createProgressTracker, type ProgressTracker } from './tracker'

const LOCAL_WRITE_INTERVAL_MS = 5000

/** Identity of the episode being recorded. */
export interface RecorderTarget {
  malId: number
  /** Surrogate episode key; absent or invalid means no server sync. */
  episodeId?: number
  number: number
}

/** Collaborators, replaced in tests. */
export interface RecorderDeps {
  tracker?: ProgressTracker
  now?: () => number
  sendBeacon?: (url: string, body: Blob) => boolean
  isSignedIn?: () => boolean
}

/** Recorder handle. */
export interface ProgressRecorder extends ProgressTracker {
  /** Page is going away: persist locally and by beacon. */
  flush: (currentTime: number, duration: number) => void
}

/** Creates the recorder of an episode. */
export const createProgressRecorder = (
  target: RecorderTarget,
  deps: RecorderDeps = {}
): ProgressRecorder => {
  const tracker =
    deps.tracker ??
    createProgressTracker({
      malId: target.malId,
      episodeId: target.episodeId,
      episodeNumber: target.number,
    })
  const now = deps.now ?? Date.now
  const sendBeacon =
    deps.sendBeacon ??
    ((url, body) =>
      typeof navigator !== 'undefined' &&
      typeof navigator.sendBeacon === 'function' &&
      navigator.sendBeacon(url, body))
  // Writes may create the guest session; the exit beacon needs one already.
  const canSync = deps.isSignedIn ?? canUploadProgress
  const canBeacon = deps.isSignedIn ?? canSyncProgress
  let lastLocalAt = Number.NEGATIVE_INFINITY

  const saveLocal = (position: number, duration: number, force: boolean) => {
    const at = now()
    if (!force && at - lastLocalAt < LOCAL_WRITE_INTERVAL_MS) return
    lastLocalAt = at
    writeLocalProgress(target.malId, target.number, position, duration, at)
  }

  return {
    onTimeUpdate(position, duration) {
      saveLocal(position, duration, false)
      return canSync()
        ? tracker.onTimeUpdate(position, duration)
        : Promise.resolve()
    },
    onPause(position, duration) {
      saveLocal(position, duration, true)
      return canSync() ? tracker.onPause(position, duration) : Promise.resolve()
    },
    onEnded(position, duration) {
      saveLocal(duration > 0 ? duration : position, duration, true)
      return canSync() ? tracker.onEnded(position, duration) : Promise.resolve()
    },
    flush(position, duration) {
      if (position <= 0) return
      saveLocal(position, duration, true)
      const payload = buildWatchProgressPayload({
        malId: target.malId,
        episodeId: target.episodeId,
        episodeNumber: target.number,
        currentTime: position,
        duration,
      })
      if (!payload || !canBeacon()) return
      sendBeacon(
        WATCH_PROGRESS_ENDPOINT,
        new Blob([JSON.stringify(payload)], { type: 'application/json' })
      )
    },
  }
}
