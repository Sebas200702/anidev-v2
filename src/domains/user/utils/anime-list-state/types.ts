/**
 * Types for the per-anime list state shown on the detail page.
 *
 * @module domains/user/utils/anime-list-state/types
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'

/** List membership of one anime plus how many episodes were completed. */
export interface AnimeListState {
  isAuthenticated: boolean
  entry: {
    status: UserListStatus
    isFavorite: boolean
    score: number | null
  } | null
  watchedEpisodes: number
}
