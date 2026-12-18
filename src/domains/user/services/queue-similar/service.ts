/**
 * What plays next when the queue ran out and the viewer chose "Play something
 * similar".
 *
 * @module domains/user/services/queue-similar/service
 * @remarks
 * Similar means sharing a genre with what just played, best scored first. The
 * answer is the same for everybody, so it needs no account. Adult titles never
 * come back.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { music } from '@db/schemas/music'
import { findTracksBySimilarAnime } from '@music/repositories/for-you'
import { dbError } from '@shared/errors/db-errors'
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm'

/** An anime with the genres of another one. */
export interface SimilarAnime {
  malId: number
  title: string
}

/** A song of an anime with the genres of the one the last song came from. */
export interface SimilarTrack {
  musicId: number
  title: string
}

const MAX = 10

export const queueSimilarService = {
  /** Anime that share a genre with `malId`, best scored first. */
  async forAnime(malId: number, limit = MAX): Promise<SimilarAnime[]> {
    try {
      const shared = db
        .select({ id: animeGenre.genreId })
        .from(animeGenre)
        .where(eq(animeGenre.animeId, malId))
      return await db
        .selectDistinct({
          malId: anime.malId,
          title: anime.title,
          score: anime.score,
        })
        .from(animeGenre)
        .innerJoin(anime, eq(anime.malId, animeGenre.animeId))
        .where(
          and(
            inArray(animeGenre.genreId, shared),
            ne(anime.malId, malId),
            eq(anime.isAdult, false)
          )
        )
        .orderBy(sql`${anime.score} desc nulls last`, desc(anime.malId))
        .limit(Math.min(limit, MAX))
        .then((rows) => rows.map(({ malId, title }) => ({ malId, title })))
    } catch (error) {
      throw dbError('[QUEUE_SIMILAR_ANIME]', { malId }, error)
    }
  },

  /** Playable songs of anime that share a genre with the one of `musicId`. */
  async forMusic(musicId: number, limit = MAX): Promise<SimilarTrack[]> {
    try {
      const [link] = await db
        .select({ animeId: animeMusic.animeId })
        .from(animeMusic)
        .where(eq(animeMusic.musicId, musicId))
        .limit(1)
      if (!link) return []
      const ids = (
        await findTracksBySimilarAnime(link.animeId, limit + 1)
      ).filter((id) => id !== musicId)
      if (ids.length === 0) return []
      const rows = await db
        .select({ id: music.id, title: music.title })
        .from(music)
        .where(inArray(music.id, ids))
      const byId = new Map(rows.map((row) => [row.id, row.title]))
      return ids.slice(0, Math.min(limit, MAX)).flatMap((id) => {
        const title = byId.get(id)
        return title ? [{ musicId: id, title }] : []
      })
    } catch (error) {
      throw dbError('[QUEUE_SIMILAR_MUSIC]', { musicId }, error)
    }
  },
}
