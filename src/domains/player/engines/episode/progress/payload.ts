/**
 * Wire format and transport of `/api/user/watch-progress`.
 *
 * Matches `putWatchProgressRequestSchema` (`PUT` canonical verb) and silently
 * ignores 401/403 responses so anonymous viewers can watch without errors.
 *
 * @module domains/player/engines/episode/progress/payload
 */
import { withSessionRecovery } from '@utils/ensure-session'

export const WATCH_PROGRESS_ENDPOINT = '/api/user/watch-progress'
export const WATCH_PROGRESS_INTERVAL_MS = 15_000

export interface WatchProgressPayload {
  animeId: number
  episodeId: number
  episodeNumber?: number
  progressSeconds: number
  durationSeconds?: number
  /** Move the anime in the list when the episode is completed. */
  moveInList?: boolean
  /** Share of the episode that counts it as watched. */
  completionThreshold?: number
}

/** Settings the player sends along with the progress. */
export interface WatchProgressSettings {
  moveInList?: boolean
  completionThreshold?: number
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
    const response = await withSessionRecovery(() =>
      fetchImpl(WATCH_PROGRESS_ENDPOINT, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      })
    )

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
