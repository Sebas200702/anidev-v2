/**
 * Types for the list import repository.
 *
 * @module domains/user/repositories/list-import/types
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'

/** One row to upsert into `user_anime_list`. */
export interface ImportListRow {
  animeId: number
  status: UserListStatus
  score: number | null
  episodesWatched: number | null
  /** The remote `updatedAt`; stored as-is so re-imports are idempotent. */
  updatedAt: Date
}

/** Outcome of an import write; rows the recency guard skipped are in neither. */
export interface ImportListResult {
  created: number
  updated: number
}
