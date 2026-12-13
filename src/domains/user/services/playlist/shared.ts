/**
 * Public side of the playlist service: shared reads, search and likes.
 *
 * @module domains/user/services/playlist/shared
 * @remarks
 * Published and unlisted playlists are readable by anyone holding the id;
 * private ones only by their owner. Anything else is a 404, so existence is
 * never leaked.
 */
import {
  CONTAINING_PLAYLISTS_LIMIT,
  PUBLISHED_PAGE_SIZE,
} from '@user/constants'
import { playlistNotFound } from '@user/errors'
import { mapPlaylist } from '@user/mappers/playlist'
import { playlistRepository } from '@user/repositories/playlist'
import { withTracks } from './detail'

interface PublishedSearch {
  q?: string
  page: number
}

export const playlistSharedService = {
  /**
   * Reads a playlist for `viewerId` (`undefined` = anonymous).
   *
   * @throws 404 `PLAYLIST_NOT_FOUND` for a private playlist of someone else.
   */
  async getReadable(viewerId: string | undefined, playlistId: number) {
    const shared = await playlistRepository.findSharedById(playlistId)
    if (shared) return withTracks(shared)
    const owned = viewerId
      ? await playlistRepository.findOwned(viewerId, playlistId)
      : undefined
    if (!owned) throw playlistNotFound(playlistId)
    return withTracks(owned)
  },

  /** Published playlists only (never unlisted), most liked first. */
  async searchPublished({ q, page }: PublishedSearch) {
    const rows = await playlistRepository.findPublished({
      query: q,
      sort: 'likes',
      limit: PUBLISHED_PAGE_SIZE,
      offset: (page - 1) * PUBLISHED_PAGE_SIZE,
    })
    return { items: rows.map(mapPlaylist), page, pageSize: PUBLISHED_PAGE_SIZE }
  },

  /** @throws 404 when the playlist is private or missing. */
  async like(userId: string, playlistId: number) {
    const result = await playlistRepository.like(playlistId, userId)
    if (result.status === 'unavailable') throw playlistNotFound(playlistId)
    return { playlistId, liked: true, likeCount: result.likeCount }
  },

  /** @throws 404 when the playlist does not exist. */
  async unlike(userId: string, playlistId: number) {
    const result = await playlistRepository.unlike(playlistId, userId)
    if (result.status === 'unavailable') throw playlistNotFound(playlistId)
    return { playlistId, liked: false, likeCount: result.likeCount }
  },

  /**
   * Published playlists that hold a song, for its page. Only what the page
   * shows: name, whether it is generated, and how many tracks it has.
   */
  async listPublishedContaining(musicId: number) {
    const rows = await playlistRepository.findPublishedContaining(
      musicId,
      CONTAINING_PLAYLISTS_LIMIT
    )
    return rows.map(({ id, name, ownerKind, trackCount }) => ({
      id,
      name,
      ownerKind,
      trackCount,
    }))
  },
}
