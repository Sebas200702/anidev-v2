/**
 * Genre-based lookups behind "Play something similar".
 *
 * @module domains/user/repositories/queue-similar/repository
 * @remarks
 * Adult titles never come back. Rows are ordered best scored first.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { animeGenre } from '@db/schemas/anime-taxonomy-relations'
import { episode } from '@db/schemas/episode'
import { manga } from '@db/schemas/manga'
import { mangaGenre } from '@db/schemas/manga-relations'
import { music } from '@db/schemas/music'
import { wrapDb } from '@shared/errors/db-errors'
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm'
import type { SimilarAnimeRow, SimilarMangaRow, SimilarMusicRow } from './types'

/** Repository for the genre matches of the "similar" queue answer. */
export const queueSimilarRepository = {
  /**
   * Finds anime that share a genre with `malId`.
   *
   * @param malId - MyAnimeList id of the anime that just played
   * @param limit - Most rows to return
   * @throws {InfraError} On database failure
   */
  async findSimilarAnime(
    malId: number,
    limit: number
  ): Promise<SimilarAnimeRow[]> {
    return wrapDb('[QUEUE_SIMILAR_ANIME]', { malId }, async () => {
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
        .limit(limit)
    })
  },

  /**
   * Finds manga that share a genre with `malId`.
   *
   * @param malId - MyAnimeList id of the manga that just played
   * @param limit - Most rows to return
   * @throws {InfraError} On database failure
   */
  async findSimilarManga(
    malId: number,
    limit: number
  ): Promise<SimilarMangaRow[]> {
    return wrapDb('[QUEUE_SIMILAR_MANGA]', { malId }, async () => {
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
        .limit(limit)
    })
  },

  /**
   * Finds the anime a song belongs to.
   *
   * @param musicId - `music.id`
   * @returns The first linked anime id; `undefined` when there is none
   * @throws {InfraError} On database failure
   */
  async findAnimeIdOfMusic(musicId: number): Promise<number | undefined> {
    return wrapDb('[QUEUE_SIMILAR_MUSIC]', { musicId }, async () => {
      const [link] = await db
        .select({ animeId: animeMusic.animeId })
        .from(animeMusic)
        .where(eq(animeMusic.musicId, musicId))
        .limit(1)
      return link?.animeId
    })
  },

  /**
   * Loads the titles of some songs.
   *
   * @param ids - `music.id` values
   * @throws {InfraError} On database failure
   */
  async findMusicTitles(ids: number[]): Promise<SimilarMusicRow[]> {
    return wrapDb('[QUEUE_SIMILAR_MUSIC_TITLES]', { count: ids.length }, () =>
      db
        .select({ id: music.id, title: music.title })
        .from(music)
        .where(inArray(music.id, ids))
    )
  },
}
