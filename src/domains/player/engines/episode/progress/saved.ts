/**
 * Where an episode should resume from: the account first, then this device.
 *
 * @module domains/player/engines/episode/progress/saved
 */
import { canSyncProgress, markUnauthorized } from './auth-state'
import { readLocalProgress } from './local'
import type { FetchLike } from './tracker'

interface ServerEntry {
  episodeNumber: number
  progressSeconds: number
  durationSeconds: number | null
  completed: boolean
}

/** Saved position and the length it was saved against. */
export interface SavedProgress {
  seconds: number
  duration: number
}

const isEntry = (value: unknown): value is ServerEntry =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as ServerEntry).episodeNumber === 'number' &&
  typeof (value as ServerEntry).progressSeconds === 'number'

const fetchServerProgress = async (
  malId: number,
  number: number,
  fetchImpl: FetchLike,
  signal?: AbortSignal
): Promise<SavedProgress | undefined> => {
  if (!canSyncProgress()) return undefined
  try {
    const response = await fetchImpl(
      `/api/user/watch-progress?animeId=${malId}`,
      { credentials: 'same-origin', signal }
    )
    if (response.status === 401) markUnauthorized()
    if (!response.ok) return undefined
    const body = (await response.json()) as { data?: unknown }
    const entries = Array.isArray(body.data) ? body.data : []
    const entry = entries
      .filter(isEntry)
      .find((candidate) => candidate.episodeNumber === number)
    if (!entry) return undefined
    return {
      seconds: entry.completed ? 0 : entry.progressSeconds,
      duration: entry.durationSeconds ?? 0,
    }
  } catch {
    return undefined
  }
}

/**
 * Saved progress of an episode: the account's when signed in and present,
 * otherwise the local fallback. `undefined` when there is none.
 */
export const loadSavedProgress = async (
  malId: number,
  number: number,
  fetchImpl: FetchLike = fetch,
  signal?: AbortSignal
): Promise<SavedProgress | undefined> => {
  const server = await fetchServerProgress(malId, number, fetchImpl, signal)
  if (server) return server
  const local = readLocalProgress(malId, number)
  return local && { seconds: local.seconds, duration: local.duration }
}
