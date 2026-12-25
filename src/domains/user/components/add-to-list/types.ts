/**
 * Types for the {@link AddToList} control.
 *
 * @module domains/user/components/add-to-list/types
 */
import type { UserListStatus } from '@user/schemas/user-list-schema'

/** The viewer's current list entry for one anime. */
export interface AddToListEntry {
  status: UserListStatus
  isFavorite: boolean
  score: number | null
}

/** Props accepted by {@link AddToList}. */
export interface AddToListProps {
  /** MyAnimeList id of the anime; sent as `animeId`. */
  malId: number
  /** Whether a session exists; anonymous viewers get the sign-in link. */
  isAuthenticated: boolean
  /** Current entry, or `null` when the anime is not in any list. */
  entry: AddToListEntry | null
  /** `menu` renders menu rows for use inside `AddToMenu`; default is standalone. */
  variant?: 'default' | 'menu'
}

/** One `<option>` of the status select. */
export interface ListStatusOption {
  value: UserListStatus
  label: string
}

/** Mutation the control can send. */
export type ListAction = 'save' | 'remove'

/** A ready-to-send `fetch` call. */
export interface ListRequest {
  url: string
  init: RequestInit
}

/** Everything a removal erases, as the API answers it. */
export interface ListEntry {
  animeId: number
  status: UserListStatus
  isFavorite: boolean
  score: number | null
  episodesWatched: number | null
  addedAt: string
  updatedAt: string
}

/** What the UI needs to know after a mutation settles. */
export interface ListResult {
  ok: boolean
  message: string
  /** The removed row, to put it back. */
  entry?: ListEntry
}

/** Minimal `fetch` signature, injectable for tests. */
export type ListFetcher = (url: string, init: RequestInit) => Promise<Response>
