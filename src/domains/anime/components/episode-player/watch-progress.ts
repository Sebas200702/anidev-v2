/**
 * Watch-progress synchronization for `/api/user/watch-progress`.
 *
 * Matches `putWatchProgressRequestSchema` (`PUT` canonical verb) and silently
 * ignores 401/403 responses so anonymous viewers can watch without errors.
 *
 * @module domains/anime/components/episode-player/watch-progress
 */

export const WATCH_PROGRESS_ENDPOINT = '/api/user/watch-progress'
export const WATCH_PROGRESS_INTERVAL_MS = 15_000

export interface WatchProgressPayload {
  animeId: number
  episodeId: number
  episodeNumber?: number
  progressSeconds: number
  durationSeconds?: number
}

export interface WatchProgressInput {
  malId: number
  episodeId?: number
  episodeNumber: number
  currentTime: number
  duration: number
}

export interface WatchProgressSaveResult {
  ok: boolean
  status: number | null
  ignored: boolean
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export function buildWatchProgressPayload(
  input: WatchProgressInput
): WatchProgressPayload | null {
  if (
    !input.episodeId ||
    !Number.isInteger(input.episodeId) ||
    input.episodeId <= 0
  ) {
    return null
  }
  if (!Number.isFinite(input.currentTime) || input.currentTime < 0) {
    return null
  }

  const payload: WatchProgressPayload = {
    animeId: input.malId,
    episodeId: input.episodeId,
    episodeNumber: input.episodeNumber,
    progressSeconds: Math.floor(input.currentTime),
  }

  if (Number.isFinite(input.duration) && input.duration > 0) {
    payload.durationSeconds = Math.floor(input.duration)
  }

  return payload
}

export async function saveWatchProgress(
  payload: WatchProgressPayload,
  fetchImpl: FetchLike = fetch
): Promise<WatchProgressSaveResult> {
  try {
    const response = await fetchImpl(WATCH_PROGRESS_ENDPOINT, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    })

    if (response.status === 401 || response.status === 403) {
      return { ok: false, status: response.status, ignored: true }
    }

    return {
      ok: response.ok,
      status: response.status,
      ignored: false,
    }
  } catch {
    return { ok: false, status: null, ignored: true }
  }
}

export interface ProgressTrackerOptions {
  malId: number
  episodeId?: number
  episodeNumber: number
  intervalMs?: number
  now?: () => number
  fetchImpl?: FetchLike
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

    const timestamp = now()
    if (!force) {
      if (timestamp - lastSavedAt < intervalMs) return
      if (payload.progressSeconds === lastSavedSeconds) return
    }

    lastSavedAt = timestamp
    lastSavedSeconds = payload.progressSeconds
    const result = await saveWatchProgress(payload, fetchImpl)
    if (result.ignored && result.status !== null) rejected = true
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
