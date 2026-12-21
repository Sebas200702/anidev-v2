/**
 * Row shape of the relational user anime list.
 *
 * @module domains/user/types/user-list-repository-types
 */
export interface UserListRow {
  userId: string
  animeId: number
  status: string
  isFavorite: boolean
  score: number | null
  episodesWatched: number | null
  addedAt: Date
  updatedAt: Date
}
