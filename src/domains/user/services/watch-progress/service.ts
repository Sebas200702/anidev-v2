/**
 * Service for watch progress reconciliation.
 *
 * @module domains/user/services/watch-progress/service
 */
import { watchProgressRepository } from '@user/repositories/watch-progress'
import {
  mapWatchProgress,
  mapWatchProgressEntry,
} from '@user/mappers/watch-progress'
import { referencedEpisodeNotFound } from '@user/errors'
import type { WatchProgressRequest } from '@user/schemas/watch-progress-schema'
import { moveInList } from './move-in-list'

type WatchProgressEntry = WatchProgressRequest

const DEFAULT_THRESHOLD = 0.9
const MIN_THRESHOLD = 0.7
const MAX_THRESHOLD = 1

const clampThreshold = (value: number | undefined): number =>
  value === undefined
    ? DEFAULT_THRESHOLD
    : Math.min(MAX_THRESHOLD, Math.max(MIN_THRESHOLD, value))

const computeCompleted = (
  entry: WatchProgressEntry,
  threshold: number | undefined
): boolean => {
  if (!entry.durationSeconds || entry.durationSeconds <= 0) return false
  return (
    entry.progressSeconds / entry.durationSeconds >= clampThreshold(threshold)
  )
}

export const watchProgressService = {
  async list(userId: string, animeId?: number) {
    const rows = await watchProgressRepository.getWatchProgress(userId)
    if (animeId) {
      return mapWatchProgress(rows.filter((r) => r.animeId === animeId))
    }
    const incomplete = rows.filter((r) => !r.completed)
    const byAnime = new Map<number, (typeof rows)[number]>()
    for (const r of incomplete.sort(
      (a, b) => b.watchedAt.getTime() - a.watchedAt.getTime()
    )) {
      if (!byAnime.has(r.animeId)) byAnime.set(r.animeId, r)
    }
    return mapWatchProgress([...byAnime.values()])
  },

  /**
   * Persists progress for an episode that belongs to `entry.animeId`.
   *
   * @throws ReferencedEpisodeNotFoundError (404) when the episode does not exist
   * or belongs to another anime.
   * @remarks The newest-or-better decision is made atomically by the
   * repository, not by a read-then-write here (TOCTOU).
   */
  async upsert(userId: string, entry: WatchProgressEntry) {
    const episodeNumber = await watchProgressRepository.findEpisodeNumber(
      entry.animeId,
      entry.episodeId
    )
    if (episodeNumber === undefined)
      throw referencedEpisodeNotFound(entry.animeId, entry.episodeId)

    const { moveInList: move, completionThreshold, ...saved } = entry
    const completed = computeCompleted(saved, completionThreshold)
    const row = await watchProgressRepository.upsertWatchProgress(
      userId,
      { ...saved, episodeNumber: saved.episodeNumber ?? episodeNumber },
      completed
    )
    if (move && completed)
      await moveInList(userId, saved.animeId, episodeNumber)
    return mapWatchProgressEntry(row)
  },
  /** Forgets where the user left every episode. */
  clear: (userId: string): Promise<number> =>
    watchProgressRepository.clearWatchProgress(userId),
}
