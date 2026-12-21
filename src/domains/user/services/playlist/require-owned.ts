/**
 * Owner-scoped playlist lookup: another user's playlist reads as missing.
 *
 * @module domains/user/services/playlist/require-owned
 */
import { playlistNotFound } from '@user/errors'
import { playlistRepository } from '@user/repositories/playlist'

/** @throws 404 `PLAYLIST_NOT_FOUND` when `userId` does not own the playlist. */
export const requireOwned = async (userId: string, playlistId: number) => {
  const found = await playlistRepository.findOwned(userId, playlistId)
  if (!found) throw playlistNotFound(playlistId)
  return found
}
