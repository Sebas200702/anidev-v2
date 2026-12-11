/**
 * Popularity queries of the system playlists.
 *
 * @module domains/music/repositories/system-playlist-tracks/popular
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { musicPlay } from '@db/schemas/music-play'
import { and, asc, count, desc, eq, gte, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import {
  POPULAR_MIN_PLAYED_TRACKS,
  POPULAR_PLAYS_WINDOW_DAYS,
} from '@music/play-constants'
import { trackIds } from './order'
import { publicTrackFilter } from './playable'

const DAY_MS = 24 * 60 * 60 * 1000

/** Most played playable tracks of the recent window (ties: lower id). */
const findMostPlayedTracks = async (limit: number): Promise<number[]> => {
  const since = new Date(Date.now() - POPULAR_PLAYS_WINDOW_DAYS * DAY_MS)
  const rows = await db
    .select({ id: music.id })
    .from(musicPlay)
    .innerJoin(music, eq(music.id, musicPlay.musicId))
    .where(and(gte(musicPlay.playedAt, since), publicTrackFilter()))
    .groupBy(music.id)
    .orderBy(desc(count()), asc(music.id))
    .limit(limit)
  return trackIds(rows)
}

/** Tracks of the most followed anime (MAL `members`), the cold-start signal. */
const findMostFollowedTracks = async (limit: number): Promise<number[]> => {
  const rows = await db
    .select({ id: music.id })
    .from(animeMusic)
    .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
    .innerJoin(music, eq(music.id, animeMusic.musicId))
    .where(publicTrackFilter())
    .groupBy(music.id)
    .orderBy(sql`max(${anime.members}) desc nulls last`, asc(music.id))
    .limit(limit)
  return trackIds(rows)
}

/**
 * Globally popular tracks.
 *
 * @remarks Ranked by plays over the last {@link POPULAR_PLAYS_WINDOW_DAYS}
 * days. When fewer than {@link POPULAR_MIN_PLAYED_TRACKS} playable tracks
 * were played in that window (or `limit`, if smaller) the signal is too thin,
 * so it falls back to the MAL `members` ranking. A play ranking shorter than
 * `limit` (but past the threshold) is topped up from that same ranking,
 * play-ranked tracks first, so the list never shrinks.
 */
export const findPopularTracks = async (limit: number): Promise<number[]> => {
  try {
    const played = await findMostPlayedTracks(limit)
    if (played.length < Math.min(POPULAR_MIN_PLAYED_TRACKS, limit)) {
      return await findMostFollowedTracks(limit)
    }
    if (played.length >= limit) return played
    // Over-fetch by the played count so skipping them still fills the limit.
    const alreadyIncluded = new Set(played)
    const followed = await findMostFollowedTracks(limit + played.length)
    const topUp = followed.filter((id) => !alreadyIncluded.has(id))
    return [...played, ...topUp].slice(0, limit)
  } catch (error) {
    throw dbError('[FIND_POPULAR_TRACKS]', { limit }, error)
  }
}
