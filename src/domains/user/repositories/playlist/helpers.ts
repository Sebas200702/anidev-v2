/**
 * Query helpers shared by the playlist repository modules.
 *
 * @module domains/user/repositories/playlist/helpers
 */
import { playlist } from '@db/schemas/playlist'
import { playlistTrack } from '@db/schemas/playlist-track'
import { sql } from 'drizzle-orm'
import type { db } from '@db/client'

/** Transaction handle accepted by {@link lockUserPlaylists}. */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/**
 * Serializes playlist creation of one user for the rest of the transaction
 * (advisory lock), so a count-then-insert cap check cannot race.
 */
export const lockUserPlaylists = async (tx: Tx, userId: string) => {
  const lockKey = `playlist-owner:${userId}`
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`
  )
}

/** True when `proposed` holds exactly the ids of `current`, each once. */
export const isPermutation = (current: number[], proposed: number[]) => {
  if (current.length !== proposed.length) return false
  const expected = new Set(current)
  return (
    new Set(proposed).size === proposed.length &&
    proposed.every((id) => expected.has(id))
  )
}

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
