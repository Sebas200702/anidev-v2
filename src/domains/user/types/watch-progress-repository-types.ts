/**
 * Row shape of one watch-progress record.
 *
 * @module domains/user/types/watch-progress-repository-types
 */
export interface WatchProgressRow {
  userId: string
  animeId: number
  episodeId: number
  episodeNumber: number
  progressSeconds: number
  durationSeconds: number | null
  completed: boolean
  watchedAt: Date
  updatedAt: Date
}
