/**
 * Application service for user playlists (owner-only).
 *
 * @module domains/user/services/playlist/service
 * @remarks
 * Every operation resolves the playlist through the owner-scoped lookup, so a
 * playlist of another user is indistinguishable from a missing one (404).
 */
import { musicRepository } from '@music/repositories/music'
import { musicNotFound } from '@music/errors'
import {
  MAX_PLAYLISTS_PER_USER,
  MAX_TRACKS_PER_PLAYLIST,
} from '@user/constants'
import {
  playlistLimitExceeded,
  playlistNotFound,
  playlistReorderInvalid,
  playlistTrackDuplicate,
  playlistTrackNotFound,
} from '@user/errors'
import { mapPlaylist } from '@user/mappers/playlist'
import {
  playlistRepository,
  type PlaylistPatch,
  type PlaylistVisibility,
} from '@user/repositories/playlist'
import { withTracks } from './detail'
import { playlistSharedService } from './shared'

const requireOwned = async (userId: string, playlistId: number) => {
  const found = await playlistRepository.findOwned(userId, playlistId)
  if (!found) throw playlistNotFound(playlistId)
  return found
}

export const playlistService = {
  ...playlistSharedService,

  async list(userId: string) {
    const rows = await playlistRepository.listByUser(userId)
    return rows.map(mapPlaylist)
  },

  /** @throws 409 `PLAYLIST_LIMIT_EXCEEDED` past {@link MAX_PLAYLISTS_PER_USER}. */
  async create(userId: string, name: string, visibility?: PlaylistVisibility) {
    const result = await playlistRepository.createWithinCap(
      userId,
      name,
      MAX_PLAYLISTS_PER_USER,
      ...(visibility ? [visibility] : [])
    )
    if (result.status === 'limit')
      throw playlistLimitExceeded('playlists', MAX_PLAYLISTS_PER_USER)
    return mapPlaylist({ ...result.row, trackCount: 0 })
  },

  /** Playlist with its tracks as music cards, in order. */
  async getDetail(userId: string, playlistId: number) {
    return withTracks(await requireOwned(userId, playlistId))
  },

  /**
   * Updates name, description and/or visibility. Publishing stamps
   * `publishedAt` once; unpublishing keeps the likes untouched.
   */
  async update(userId: string, playlistId: number, patch: PlaylistPatch) {
    await requireOwned(userId, playlistId)
    await playlistRepository.update(playlistId, patch)
    return mapPlaylist(await requireOwned(userId, playlistId))
  },

  async remove(userId: string, playlistId: number) {
    await requireOwned(userId, playlistId)
    await playlistRepository.remove(playlistId)
  },

  /**
   * Appends a track.
   *
   * @throws 404 when the music row is missing, 409 on a duplicate or when the
   * playlist holds {@link MAX_TRACKS_PER_PLAYLIST} tracks.
   */
  async addTrack(userId: string, playlistId: number, musicId: number) {
    await requireOwned(userId, playlistId)
    const [existing] = await musicRepository.findManyByIds([musicId])
    if (!existing) throw musicNotFound(musicId)
    const result = await playlistRepository.addTrack(
      playlistId,
      musicId,
      MAX_TRACKS_PER_PLAYLIST
    )
    if (result.status === 'duplicate')
      throw playlistTrackDuplicate(playlistId, musicId)
    if (result.status === 'full')
      throw playlistLimitExceeded('tracks', MAX_TRACKS_PER_PLAYLIST)
    return { playlistId, musicId, position: result.position }
  },

  async removeTrack(userId: string, playlistId: number, musicId: number) {
    await requireOwned(userId, playlistId)
    const removed = await playlistRepository.removeTrack(playlistId, musicId)
    if (!removed) throw playlistTrackNotFound(playlistId, musicId)
  },

  /** @throws 400 `PLAYLIST_REORDER_INVALID` unless `musicIds` is a permutation. */
  async reorder(userId: string, playlistId: number, musicIds: number[]) {
    await requireOwned(userId, playlistId)
    const result = await playlistRepository.reorder(playlistId, musicIds)
    if (result === 'invalid') throw playlistReorderInvalid(playlistId)
    return { playlistId, musicIds }
  },

  /**
   * Saves a copy of a playlist as the caller's own private playlist.
   *
   * @throws 404 when the source is missing or someone else's private playlist,
   * 409 `PLAYLIST_LIMIT_EXCEEDED` at the per-user cap.
   */
  async duplicate(userId: string, sourceId: number, name?: string) {
    const result = await playlistRepository.duplicate({
      sourceId,
      userId,
      name,
      maxPlaylists: MAX_PLAYLISTS_PER_USER,
      maxTracks: MAX_TRACKS_PER_PLAYLIST,
    })
    if (result.status === 'unavailable') throw playlistNotFound(sourceId)
    if (result.status === 'limit')
      throw playlistLimitExceeded('playlists', MAX_PLAYLISTS_PER_USER)
    return mapPlaylist(await requireOwned(userId, result.id))
  },

  /**
   * Private playlist holding `musicIds` in order, created atomically (never
   * visible half-built).
   *
   * @throws 409 `PLAYLIST_LIMIT_EXCEEDED` at the per-user cap
   */
  async createWithTracks(userId: string, name: string, musicIds: number[]) {
    const result = await playlistRepository.createWithTracks({
      userId,
      name,
      musicIds,
      maxPlaylists: MAX_PLAYLISTS_PER_USER,
      maxTracks: MAX_TRACKS_PER_PLAYLIST,
    })
    if (result.status === 'limit')
      throw playlistLimitExceeded('playlists', MAX_PLAYLISTS_PER_USER)
    return mapPlaylist(await requireOwned(userId, result.row.id))
  },
}
