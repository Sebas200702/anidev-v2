/**
 * Artist queries of the system playlists.
 *
 * @module domains/music/repositories/system-playlist-tracks/artists
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { artist } from '@db/schemas/artist'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { and, asc, countDistinct, desc, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import { byAnimeScore, trackIds } from './order'
import { publicTrackFilter } from './playable'
import type { TrackGroup } from './types'

/** Artists with at least `minTracks` playable tracks, most tracks first. */
export const findTopArtists = async (
  limit: number,
  minTracks: number
): Promise<TrackGroup[]> => {
  try {
    return await db
      .select({
        id: artist.id,
        name: artist.name,
        trackCount: countDistinct(music.id),
      })
      .from(musicArtist)
      .innerJoin(artist, eq(artist.id, musicArtist.artistId))
      .innerJoin(music, eq(music.id, musicArtist.musicId))
      .where(publicTrackFilter())
      .groupBy(artist.id, artist.name)
      .having(sql`count(distinct ${music.id}) >= ${minTracks}`)
      .orderBy(desc(countDistinct(music.id)), asc(artist.id))
      .limit(limit)
  } catch (error) {
    throw dbError('[FIND_TOP_ARTISTS]', { limit, minTracks }, error)
  }
}

/** Artist tracks, best-scored anime first. */
export const findTracksByArtist = async (
  artistId: number,
  limit: number
): Promise<number[]> => {
  try {
    const rows = await db
      .select({ id: music.id })
      .from(musicArtist)
      .innerJoin(music, eq(music.id, musicArtist.musicId))
      .leftJoin(animeMusic, eq(animeMusic.musicId, music.id))
      .leftJoin(anime, eq(anime.malId, animeMusic.animeId))
      .where(and(eq(musicArtist.artistId, artistId), publicTrackFilter()))
      .groupBy(music.id)
      .orderBy(...byAnimeScore())
      .limit(limit)
    return trackIds(rows)
  } catch (error) {
    throw dbError('[FIND_TRACKS_BY_ARTIST]', { artistId }, error)
  }
}
