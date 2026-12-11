/**
 * Query helpers shared by the playlist repository modules.
 *
 * @module domains/user/repositories/playlist/helpers
 */
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'
import { sql } from 'drizzle-orm'

/** Visibilities anyone holding the id can read, like and duplicate. */
export const SHARED_VISIBILITIES: ('unlisted' | 'published')[] = [
  'unlisted',
  'published',
]

/** Playlist columns plus its track count (correlated subquery). */
export const summaryColumns = {
  id: playlist.id,
  userId: playlist.userId,
  ownerKind: playlist.ownerKind,
  sourcePlaylistId: playlist.sourcePlaylistId,
  generatorKey: playlist.generatorKey,
  name: playlist.name,
  description: playlist.description,
  visibility: playlist.visibility,
  publishedAt: playlist.publishedAt,
  likeCount: playlist.likeCount,
  createdAt: playlist.createdAt,
  updatedAt: playlist.updatedAt,
  trackCount: sql<number>`(select count(*)::int from ${playlistTrack} where ${playlistTrack.playlistId} = ${playlist.id})`,
}
