/**
 * Moves everything an anonymous user owns to the account that replaces it.
 *
 * @module lib/auth/link-anonymous/repository
 * @remarks
 * Lives in `lib` because Better Auth's `onLinkAccount` runs from the auth
 * config, and `lib` may not import domains. When a table gains a `user_id`
 * foreign key, add it here: the repository test fails until it is covered.
 */
import { getTableName, sql, type SQL } from 'drizzle-orm'
import { db } from '@db/client'
import { continueDismissal } from '@db/schemas/continue-dismissal'
import { user } from '@db/schemas/auth-schema'
import { imageSearchLearnedHash } from '@db/schemas/image-search-learned-hash'
import { mangaProgress } from '@db/schemas/manga-progress'
import { musicPlay } from '@db/schemas/music-play'
import { partyMember } from '@db/schemas/party-member'
import { partyRemoval } from '@db/schemas/party-removal'
import { partyRoom } from '@db/schemas/party-room'
import { playlist } from '@db/schemas/playlist'
import { playlistLike } from '@db/schemas/playlist-like'
import { profile } from '@db/schemas/profile'
import { searchHistory } from '@db/schemas/search-history'
import { userQueue } from '@db/schemas/user-queue'
import { userAnimeList, watchProgress } from '@db/schemas/user-media'
import {
  reparentNewestWins,
  type NewestWinsTable,
} from './reparent-newest-wins'

/** Tables keyed per user whose conflicts resolve to the newest `updated_at`. */
const NEWEST_WINS: NewestWinsTable[] = [
  {
    table: userAnimeList,
    userId: userAnimeList.userId,
    keys: [userAnimeList.animeId],
    updatedAt: userAnimeList.updatedAt,
  },
  {
    table: watchProgress,
    userId: watchProgress.userId,
    keys: [watchProgress.episodeId],
    updatedAt: watchProgress.updatedAt,
  },
  {
    table: mangaProgress,
    userId: mangaProgress.userId,
    keys: [mangaProgress.mangaId],
    updatedAt: mangaProgress.updatedAt,
  },
  {
    table: continueDismissal,
    userId: continueDismissal.userId,
    keys: [continueDismissal.kind, continueDismissal.mediaId],
    updatedAt: continueDismissal.dismissedAt,
  },
  {
    table: userQueue,
    userId: userQueue.userId,
    keys: [],
    updatedAt: userQueue.updatedAt,
  },
]

const t = (table: Parameters<typeof getTableName>[0]) =>
  sql.identifier(getTableName(table))

/** Plain owner change for tables whose rows never collide. */
const move = (
  table: Parameters<typeof getTableName>[0],
  column: string,
  anonymousId: string,
  newId: string
): SQL =>
  sql`update ${t(table)} set ${sql.identifier(column)} = ${newId}
    where ${sql.identifier(column)} = ${anonymousId}`

const buildStatements = (anonymousId: string, newId: string): SQL[] => [
  ...NEWEST_WINS.flatMap((entry) =>
    reparentNewestWins(entry, anonymousId, newId)
  ),
  // Likes: a duplicate like is dropped and the denormalized count follows.
  sql`with dropped as (
      delete from ${t(playlistLike)} a using ${t(playlistLike)} n
      where a.user_id = ${anonymousId} and n.user_id = ${newId}
      and a.playlist_id = n.playlist_id
      returning a.playlist_id
    )
    update ${t(playlist)} set like_count = greatest(like_count - 1, 0)
    where id in (select playlist_id from dropped)`,
  move(playlistLike, 'user_id', anonymousId, newId),
  // Playlists and their tracks (keyed by playlist id) follow the owner.
  move(playlist, 'user_id', anonymousId, newId),
  move(searchHistory, 'user_id', anonymousId, newId),
  move(musicPlay, 'user_id', anonymousId, newId),
  // An account that already has a profile keeps it.
  sql`delete from ${t(profile)} a
    where a.user_id = ${anonymousId}
    and exists (select 1 from ${t(profile)} n where n.user_id = ${newId})`,
  move(profile, 'user_id', anonymousId, newId),
  // Party rooms: the account's own membership wins a collision.
  sql`delete from ${t(partyMember)} a using ${t(partyMember)} n
    where a.user_id = ${anonymousId} and n.user_id = ${newId}
    and a.room_id = n.room_id`,
  move(partyMember, 'user_id', anonymousId, newId),
  move(partyRoom, 'owner_id', anonymousId, newId),
  // Signing up does not reopen the rooms a person was removed from.
  sql`delete from ${t(partyRemoval)} a using ${t(partyRemoval)} n
    where a.user_id = ${anonymousId} and n.user_id = ${newId}
    and a.room_id = n.room_id`,
  move(partyRemoval, 'user_id', anonymousId, newId),
  // Learned image hashes: an entry the account already voted keeps its row.
  sql`delete from ${t(imageSearchLearnedHash)} a using ${t(imageSearchLearnedHash)} n
    where a.user_id = ${anonymousId} and n.user_id = ${newId}
    and a.sha256 = n.sha256 and a.anime_id = n.anime_id and a.source = n.source`,
  move(imageSearchLearnedHash, 'user_id', anonymousId, newId),
]

/**
 * Re-parents every row of `anonymousId` to `newId` in one transaction.
 *
 * @remarks
 * The source row is locked first and must be an anonymous user: the plugin
 * hook guarantees it today, but this function must never be able to drain a
 * real account, so it checks for itself.
 *
 * @returns `true` when the data moved, `false` when the source is missing or
 * is not anonymous (nothing was touched)
 * @throws Whatever the database throws; the transaction rolls back, so the
 * anonymous rows stay untouched.
 */
export const moveAllUserData = (
  anonymousId: string,
  newId: string
): Promise<boolean> =>
  db.transaction(async (tx) => {
    const source = await tx.execute<{ is_anonymous: boolean | null }>(
      sql`select is_anonymous from ${t(user)} where id = ${anonymousId} for update`
    )
    if (source?.rows?.[0]?.is_anonymous !== true) return false
    for (const statement of buildStatements(anonymousId, newId)) {
      await tx.execute(statement)
    }
    return true
  })
