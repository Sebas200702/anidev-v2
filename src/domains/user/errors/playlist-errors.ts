/**
 * Errors raised by user playlists.
 *
 * @module domains/user/errors/playlist-errors
 * @remarks
 * - `PLAYLIST_NOT_FOUND` → 404 (missing **or** owned by someone else, so
 *   existence is never leaked) and `PLAYLIST_TRACK_NOT_FOUND` → 404.
 * - `PLAYLIST_LIMIT_EXCEEDED` / `PLAYLIST_TRACK_DUPLICATE` → 409.
 * - `PLAYLIST_REORDER_INVALID` → 400 (unmapped domain codes default to 400).
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/** Builds the 404 error for an unknown or foreign playlist. */
export const playlistNotFound = (playlistId: number) =>
  new DomainError(ErrorCodes.PLAYLIST_NOT_FOUND, 'Playlist not found', {
    playlistId,
  })

/** Builds the 404 error for a track that is not in the playlist. */
export const playlistTrackNotFound = (playlistId: number, musicId: number) =>
  new DomainError(
    ErrorCodes.PLAYLIST_TRACK_NOT_FOUND,
    'Track is not in this playlist',
    { playlistId, musicId }
  )

/** Builds the 409 error for a reached playlist or track cap. */
export const playlistLimitExceeded = (
  kind: 'playlists' | 'tracks',
  limit: number
) =>
  new DomainError(
    ErrorCodes.PLAYLIST_LIMIT_EXCEEDED,
    `Playlist limit reached: at most ${limit} ${kind}`,
    { kind, limit }
  )

/** Builds the 409 error for a track already in the playlist. */
export const playlistTrackDuplicate = (playlistId: number, musicId: number) =>
  new DomainError(
    ErrorCodes.PLAYLIST_TRACK_DUPLICATE,
    'Track is already in this playlist',
    { playlistId, musicId }
  )

/** Builds the 400 error for a reorder that is not a permutation. */
export const playlistReorderInvalid = (playlistId: number) =>
  new DomainError(
    ErrorCodes.PLAYLIST_REORDER_INVALID,
    'musicIds must be a permutation of the playlist tracks',
    { playlistId }
  )
