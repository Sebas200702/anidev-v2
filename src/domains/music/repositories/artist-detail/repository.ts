/**
 * Data access for the artist detail page.
 *
 * @module domains/music/repositories/artist-detail/repository
 */
import { db } from '@db/client'
import { artist } from '@db/schemas/artist'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { staff } from '@db/schemas/staff'
import { safeMusicFilter } from '@music/repositories/safe-music'
import type {
  ArtistDetailRow,
  ArtistThemeStatsRow,
  ArtistYearRow,
} from '@music/types'
import { dbError } from '@shared/errors/db-errors'
import { and, countDistinct, eq, sql } from 'drizzle-orm'

/** Join of an artist to its visible themes (parental floor applied). */
const visibleThemesJoin = () =>
  and(eq(music.id, musicArtist.musicId), safeMusicFilter())

const countOfType = (type: 'OP' | 'ED') =>
  sql<number>`count(distinct ${music.id}) filter (where ${music.type} = ${type})`.mapWith(
    Number
  )

/**
 * Repository of the artist page.
 *
 * @remarks
 * **Tables:** `artist` → `staff` (by `malId`), `music_artist` → `music`.
 * Only themes that pass the parental floor ({@link safeMusicFilter}) are
 * counted, like the artist search.
 */
export const artistDetailRepository = {
  /**
   * Loads one artist with the birth date and biography of its staff row.
   *
   * @param id - Internal artist id
   * @returns The row, or `undefined` when the artist does not exist
   * @throws {InfraError} On database failure
   */
  async getArtist(id: number): Promise<ArtistDetailRow | undefined> {
    try {
      const [row] = await db
        .select({
          id: artist.id,
          name: artist.name,
          malId: artist.malId,
          birthday: staff.birthday,
          about: staff.about,
        })
        .from(artist)
        .leftJoin(staff, eq(staff.malId, artist.malId))
        .where(eq(artist.id, id))
        .limit(1)
      return row
    } catch (error) {
      throw dbError('[GET_ARTIST_DETAIL]', { id }, error)
    }
  },

  /**
   * Counts the visible themes of an artist, in total and by type.
   *
   * @param id - Internal artist id
   * @returns Zero counts for an artist without themes
   * @throws {InfraError} On database failure
   */
  async getThemeStats(id: number): Promise<ArtistThemeStatsRow> {
    try {
      const [row] = await db
        .select({
          themes: countDistinct(music.id),
          openings: countOfType('OP'),
          endings: countOfType('ED'),
        })
        .from(musicArtist)
        .innerJoin(music, visibleThemesJoin())
        .where(eq(musicArtist.artistId, id))
      return row ?? { themes: 0, openings: 0, endings: 0 }
    } catch (error) {
      throw dbError('[GET_ARTIST_THEME_STATS]', { id }, error)
    }
  },

  /**
   * Counts the visible themes per release year (`null` = undated).
   *
   * @param id - Internal artist id
   * @returns One row per year, oldest first, undated last
   * @throws {InfraError} On database failure
   */
  async getThemeYears(id: number): Promise<ArtistYearRow[]> {
    const year = sql<
      number | null
    >`extract(year from ${music.releaseDate})::int`
    try {
      return await db
        .select({ year, themes: countDistinct(music.id) })
        .from(musicArtist)
        .innerJoin(music, visibleThemesJoin())
        .where(eq(musicArtist.artistId, id))
        .groupBy(year)
        .orderBy(sql`${year} asc nulls last`)
    } catch (error) {
      throw dbError('[GET_ARTIST_THEME_YEARS]', { id }, error)
    }
  },
}
