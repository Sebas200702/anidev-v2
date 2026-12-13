/**
 * @module domains/music/repositories/anime-music/repository
 * @remarks Database access for anime-to-music relations via the `animeMusic` join table:
 * the themes of an anime and the anime context of a page of themes.
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-relations'
import { music } from '@db/schemas/music'
import { ADULT_RATINGS } from '@anime/constants'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import type { AnimeThemeDB } from '@music/types/music-db-types'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'
import type { MusicAnimeDB, MusicFirstAnimeDB } from './types'

/**
 * Reads music linked to anime records.
 *
 * @remarks Returns an {@link AnimeThemeDB} projection (`id`, `title`, `type`,
 * `sequence`, `episodes`) suitable for anime detail pages listing openings and
 * endings, **ordered by the theme number** (`sequence NULLS LAST`) so OP1
 * precedes OP2 instead of depending on insertion order.
 * @see {@link animeService} for anime detail orchestration that may consume these rows
 * @example
 * ```typescript
 * const tracks = await animeMusicRepository.findMusicByAnimeId(5114)
 * ```
 */
export const animeMusicRepository = {
  /**
   * Loads music entries associated with an anime.
   *
   * @param animeId - Internal anime identifier (MAL ID in this schema)
   * @returns Partial {@link MusicDB} rows linked to the anime
   * @throws {InfraError} On database failure (`[MUSIC_BY_ANIME_ID]`)
   * @see {@link musicRepository.getMusicById} for full music row lookup
   * @example
   * ```typescript
   * const musicList = await animeMusicRepository.findMusicByAnimeId(5114)
   * const openings = musicList.filter((m) => m.type === 'OP')
   * ```
   */
  async findMusicByAnimeId(animeId: number): Promise<AnimeThemeDB[]> {
    try {
      const rows = await db
        .select({
          id: music.id,
          title: music.title,
          type: music.type,
          sequence: animeMusic.sequence,
          episodes: animeMusic.episodes,
        })
        .from(animeMusic)
        .innerJoin(music, eq(animeMusic.musicId, music.id))
        .where(eq(animeMusic.animeId, animeId))
        // `sequence NULLS LAST`: los temas sin número (p. ej. un AnimeThemes que
        // MAL no lista) van al final en vez de mezclarse.
        .orderBy(sql`${animeMusic.sequence} ASC NULLS LAST`, asc(music.id))

      return rows
    } catch (error) {
      throw dbError('[MUSIC_BY_ANIME_ID]', { animeId }, error)
    }
  },

  /**
   * Loads the first anime of each theme, for a whole list page in one query.
   *
   * @param musicIds - Internal music identifiers of the page
   * @returns One {@link MusicFirstAnimeDB} per linked music ID (unlinked IDs
   * are absent)
   * @remarks `DISTINCT ON (music_id)` keeps, per theme, the first non-adult
   * anime (adult ones only when nothing else is linked, which the parental
   * floor already hides) with the lowest MAL id — usually the original
   * series a theme was written for. `title` is the canonical (romaji) title.
   * Short-circuits to `[]` for an empty list.
   * @throws {InfraError} On database failure (`[FIRST_ANIME_BY_MUSIC_IDS]`)
   * @example
   * ```typescript
   * await animeMusicRepository.findFirstAnimeByMusicIds([12476])
   * // [{ musicId: 12476, malId: 52991, title: 'Sousou no Frieren' }]
   * ```
   */
  async findFirstAnimeByMusicIds(
    musicIds: number[]
  ): Promise<MusicFirstAnimeDB[]> {
    if (musicIds.length === 0) return []

    try {
      return await db
        .selectDistinctOn([animeMusic.musicId], {
          musicId: animeMusic.musicId,
          malId: anime.malId,
          title: anime.title,
        })
        .from(animeMusic)
        .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
        .where(inArray(animeMusic.musicId, musicIds))
        .orderBy(
          asc(animeMusic.musicId),
          sql`${inArray(anime.rating, [...ADULT_RATINGS])} IS TRUE`,
          asc(anime.malId)
        )
    } catch (error) {
      throw dbError('[FIRST_ANIME_BY_MUSIC_IDS]', { musicIds }, error)
    }
  },

  /**
   * Loads every anime a theme belongs to, for its song page.
   *
   * @param musicId - Internal music identifier
   * @returns One {@link MusicAnimeDB} per linked anime that passes the parental
   * floor, lowest MAL id first (usually the original series a theme was written for)
   * @remarks `sequence` is the theme number in that anime (`OP 2` → 2) and
   * `episodes` the free text MAL stores (`2-28`); both may be `null`.
   * @throws {InfraError} On database failure (`[ANIME_BY_MUSIC_ID]`)
   */
  async findAnimeByMusicId(musicId: number): Promise<MusicAnimeDB[]> {
    try {
      return await db
        .select({
          malId: anime.malId,
          title: anime.title,
          titleJapanese: anime.titleJapanese,
          type: anime.type,
          episodeCount: anime.episodes,
          year: anime.year,
          season: anime.season,
          sequence: animeMusic.sequence,
          episodes: animeMusic.episodes,
        })
        .from(animeMusic)
        .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
        .where(
          and(
            eq(animeMusic.musicId, musicId),
            safeAnimeFloor(anime.malId, anime.rating)
          )
        )
        .orderBy(asc(anime.malId))
    } catch (error) {
      throw dbError('[ANIME_BY_MUSIC_ID]', { musicId }, error)
    }
  },
}
