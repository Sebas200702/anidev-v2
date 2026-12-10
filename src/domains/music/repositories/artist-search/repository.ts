/**
 * Data access for the music artist search and browse.
 *
 * @module domains/music/repositories/artist-search/repository
 */
import { db } from '@db/client'
import { artist } from '@db/schemas/artist'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { dbError } from '@shared/errors/db-errors'
import type {
  ArtistCardRow,
  ArtistSearchFilters,
  ArtistSearchQuery,
} from '@music/types'
import { and, count, countDistinct, eq, sql } from 'drizzle-orm'
import {
  artistHavingSql,
  artistListOrderSql,
  artistNameMatchSql,
} from './helpers'

/** Song count of a grouped artist row: its visible themes. */
const songsSql = () => countDistinct(music.id)

/** Join of an artist to its visible themes (parental floor applied). */
const visibleThemesJoin = () =>
  and(eq(music.id, musicArtist.musicId), safeMusicFilter())

/**
 * Repository for searching and browsing music artists.
 *
 * @remarks
 * **Tables:** `artist` → `music_artist` → `music` → `anime_music`
 * (+ `music_stream` for `provider`)
 *
 * Only themes that pass the parental floor ({@link safeMusicFilter}) are
 * counted, and artists left without any such theme are not listed. List and
 * count share the name `WHERE` and the grouped `HAVING`
 * ({@link artistHavingSql}), so `total` always matches the pages.
 */
export const artistSearchRepository = {
  /**
   * Loads one page of artists (search, or browse without `query`).
   *
   * @param query - Validated {@link ArtistSearchQuery}
   * @returns Rows with `songs` (themes) and `anime` (distinct anime) counts
   * @throws {InfraError} On database failure
   */
  async search({
    page,
    limit,
    ...filters
  }: ArtistSearchQuery): Promise<ArtistCardRow[]> {
    const songs = songsSql()
    try {
      return await db
        .select({
          id: artist.id,
          name: artist.name,
          malId: artist.malId,
          songs,
          anime: countDistinct(animeMusic.animeId),
        })
        .from(artist)
        .innerJoin(musicArtist, eq(musicArtist.artistId, artist.id))
        .innerJoin(music, visibleThemesJoin())
        .leftJoin(animeMusic, eq(animeMusic.musicId, music.id))
        .where(artistNameMatchSql(filters.query))
        .groupBy(artist.id)
        .having(artistHavingSql(filters, sql`${songs}`))
        .orderBy(...artistListOrderSql(filters, sql`${songs}`))
        .limit(limit)
        .offset((page - 1) * limit)
    } catch (error) {
      throw dbError('[SEARCH_ARTISTS]', { page, limit, ...filters }, error)
    }
  },

  /**
   * Counts the artists matching the filters (same rules as {@link search}).
   *
   * @param filters - {@link ArtistSearchFilters} (no pagination)
   * @returns Total matching artists (`0` when none)
   * @throws {InfraError} On database failure
   */
  async count(filters: ArtistSearchFilters): Promise<number> {
    try {
      const matches = db
        .select({ id: artist.id })
        .from(artist)
        .innerJoin(musicArtist, eq(musicArtist.artistId, artist.id))
        .innerJoin(music, visibleThemesJoin())
        .where(artistNameMatchSql(filters.query))
        .groupBy(artist.id)
        .having(artistHavingSql(filters, sql`${songsSql()}`))
        .as('matches')
      const rows = await db.select({ value: count() }).from(matches)
      return rows[0]?.value ?? 0
    } catch (error) {
      throw dbError('[COUNT_ARTISTS]', filters, error)
    }
  },
}
