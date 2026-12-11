/**
 * Row and result shapes of the playlist repository.
 *
 * @module domains/user/repositories/playlist/types
 */

export type PlaylistOwnerKind = 'user' | 'system'

export type PlaylistVisibility = 'private' | 'unlisted' | 'published'

export interface PlaylistRow {
  id: number
  userId: string | null
  ownerKind: PlaylistOwnerKind
  generatorKey: string | null
  sourcePlaylistId: number | null
  name: string
  description: string | null
  visibility: PlaylistVisibility
  publishedAt: Date | null
  likeCount: number
  createdAt: Date
  updatedAt: Date
}

/** A playlist plus how many tracks it holds. */
export interface PlaylistSummaryRow extends PlaylistRow {
  trackCount: number
}

export interface PlaylistTrackRow {
  musicId: number
  position: number
}

/** Outcome of an atomic append (`full` and `duplicate` leave the data untouched). */
export type AddTrackResult =
  | { status: 'added'; position: number }
  | { status: 'duplicate' }
  | { status: 'full' }

/** Fields the owner can change; `undefined` leaves a column untouched. */
export interface PlaylistPatch {
  name?: string
  description?: string | null
  visibility?: PlaylistVisibility
}

export type LikeResult =
  /** The caller's like was recorded (`likeCount` already includes it). */
  | { status: 'changed'; likeCount: number }
  /** Nothing to do: already liked / not liked. */
  | { status: 'unchanged'; likeCount: number }
  /** Playlist missing or not published. */
  | { status: 'unavailable' }

/** Outcome of creating a playlist under the per-user cap. */
export type CreateResult =
  | { status: 'created'; row: PlaylistRow }
  | { status: 'limit' }

/** Input of `createWithTracks`. */
export interface CreateWithTracksParams {
  userId: string
  name: string
  musicIds: number[]
  maxPlaylists: number
  maxTracks: number
}

/** `invalid` leaves the playlist untouched. */
export type ReorderResult = 'ok' | 'invalid'

export interface FindPublishedParams {
  /** Restrict to user or system playlists (default: both). */
  ownerKind?: PlaylistOwnerKind
  /** Case/space-insensitive name fragment. */
  query?: string
  sort: 'likes' | 'recent'
  limit: number
  offset: number
}

export interface SystemPlaylistInput {
  generatorKey: string
  name: string
  description?: string | null
  /** Ordered tracks; duplicates are dropped keeping the first occurrence. */
  musicIds: number[]
}

export type DuplicateResult =
  | { status: 'created'; id: number }
  /** Source missing, or private and owned by someone else. */
  | { status: 'unavailable' }
  /** The user already owns the maximum number of playlists. */
  | { status: 'limit' }

export interface DuplicateParams {
  sourceId: number
  userId: string
  /** Name of the copy; defaults to the source name. */
  name?: string
  maxPlaylists: number
  maxTracks: number
}
