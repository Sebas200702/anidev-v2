/**
 * Data access for user playlists, composed from one module per responsibility.
 *
 * @module domains/user/repositories/playlist/repository
 * @remarks
 * Writes that depend on the current track set (append, reorder, like) run in a
 * transaction holding a row lock on the playlist.
 */
import { playlistContainingRepository } from './containing'
import { playlistCreateWithTracksRepository } from './create-with-tracks'
import { playlistDuplicateRepository } from './duplicate'
import { playlistLikesRepository } from './likes'
import { playlistOwnerRepository } from './owner'
import { playlistPublishedRepository } from './published'
import { playlistSystemRepository } from './system'
import { playlistTracksRepository } from './tracks'

export const playlistRepository = {
  ...playlistOwnerRepository,
  ...playlistTracksRepository,
  ...playlistPublishedRepository,
  ...playlistContainingRepository,
  ...playlistLikesRepository,
  ...playlistSystemRepository,
  ...playlistDuplicateRepository,
  ...playlistCreateWithTracksRepository,
}
