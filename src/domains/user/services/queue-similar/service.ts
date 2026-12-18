/**
 * What plays next when the queue ran out and the viewer chose "Play something
 * similar".
 *
 * @module domains/user/services/queue-similar/service
 * @remarks
 * Similar means sharing a genre with what just played, best scored first. The
 * answer is the same for everybody, so it needs no account. Adult titles never
 * come back. Each answer is cached for a few minutes: the endpoint is public.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { episode } from '@db/schemas/episode'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { manga } from '@db/schemas/manga'
import { mangaGenre } from '@db/schemas/manga-relations'
import { music } from '@db/schemas/music'
import { findTracksBySimilarAnime } from '@music/repositories/for-you'
import {
  type QueueTitle,
  toAnimeQueueTitle,
  toMangaQueueTitle,
} from '@user/services/queue-next/artwork'
import { cachedQueueAnswer } from '@user/services/queue-next/cache'
import { dbError } from '@shared/errors/db-errors'
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm'

/** An anime with the genres of another one. */
export type SimilarAnime = QueueTitle

/** A manga with the genres of another one. */
export type SimilarManga = QueueTitle

/** A song of an anime with the genres of the one the last song came from. */
export interface SimilarTrack {
  musicId: number
  title: string
}

const MAX = 10

const loadAnime = async (malId: number): Promise<SimilarAnime[]> => {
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
        episodeId: episode.id,
        episodeTitle: episode.title,
      })
      .from(animeGenre)
      .innerJoin(anime, eq(anime.malId, animeGenre.animeId))
      .leftJoin(
        episode,
        and(eq(episode.animeId, anime.malId), eq(episode.number, 1))
      )
      .where(
        and(
          inArray(animeGenre.genreId, shared),
          ne(anime.malId, malId),
          eq(anime.isAdult, false)
        )
      )
      .orderBy(sql`${anime.score} desc nulls last`, desc(anime.malId))
      .limit(MAX)
      .then((rows) => rows.map(toAnimeQueueTitle))
  } catch (error) {
    throw dbError('[QUEUE_SIMILAR_ANIME]', { malId }, error)
  }
}

const loadManga = async (malId: number): Promise<SimilarManga[]> => {
  try {
    const shared = db
      .select({ id: mangaGenre.genreId })
      .from(mangaGenre)
      .where(eq(mangaGenre.mangaId, malId))
    return await db
      .selectDistinct({
        malId: manga.malId,
        title: manga.title,
        score: manga.score,
      })
      .from(mangaGenre)
      .innerJoin(manga, eq(manga.malId, mangaGenre.mangaId))
      .where(
        and(
          inArray(mangaGenre.genreId, shared),
          ne(manga.malId, malId),
          eq(manga.isAdult, false)
        )
      )
      .orderBy(sql`${manga.score} desc nulls last`, desc(manga.malId))
      .limit(MAX)
      .then((rows) => rows.map(toMangaQueueTitle))
  } catch (error) {
    throw dbError('[QUEUE_SIMILAR_MANGA]', { malId }, error)
  }
}

const loadMusic = async (musicId: number): Promise<SimilarTrack[]> => {
  try {
    const [link] = await db
      .select({ animeId: animeMusic.animeId })
      .from(animeMusic)
      .where(eq(animeMusic.musicId, musicId))
      .limit(1)
    if (!link) return []
    const ids = (await findTracksBySimilarAnime(link.animeId, MAX + 1)).filter(
      (id) => id !== musicId
    )
    if (ids.length === 0) return []
    const rows = await db
      .select({ id: music.id, title: music.title })
      .from(music)
      .where(inArray(music.id, ids))
    const byId = new Map(rows.map((row) => [row.id, row.title]))
    return ids.slice(0, MAX).flatMap((id) => {
      const title = byId.get(id)
      return title ? [{ musicId: id, title }] : []
    })
  } catch (error) {
    throw dbError('[QUEUE_SIMILAR_MUSIC]', { musicId }, error)
  }
}

export const queueSimilarService = {
  /** Anime that share a genre with `malId`, best scored first. */
  forAnime: (malId: number): Promise<SimilarAnime[]> =>
    cachedQueueAnswer('queueSimilar', 'anime', malId, () => loadAnime(malId)),

  /** Manga that share a genre with `malId`, best scored first. */
  forManga: (malId: number): Promise<SimilarManga[]> =>
    cachedQueueAnswer('queueSimilar', 'manga', malId, () => loadManga(malId)),

  /** Playable songs of anime that share a genre with the one of `musicId`. */
  forMusic: (musicId: number): Promise<SimilarTrack[]> =>
    cachedQueueAnswer('queueSimilar', 'music', musicId, () =>
      loadMusic(musicId)
    ),
}
