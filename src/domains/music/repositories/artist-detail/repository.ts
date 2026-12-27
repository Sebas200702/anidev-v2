/**
 * Data access for the artist detail page.
 *
 * @module domains/music/repositories/artist-detail/repository
 */
import { db } from '@db/client'
import { artist } from '@db/schemas/artist'
import { music } from '@db/schemas/music'
import { musicArtist } from '@db/schemas/music-relations'
import { artistExternalLink } from '@db/schemas/entity-external-link'
import { staff, staffAlternativeName } from '@db/schemas/staff'
import { artistMediaSql } from '@media/repositories/artist-media'
import { safeMusicFilter } from '@music/repositories/safe-music'
import { themeYearSql } from '@music/repositories/theme-year'
import type {
  ArtistDetailRow,
  ArtistThemeStatsRow,
  ArtistYearRow,
} from '@music/types'
import type { StoredLink } from '@people/utils/external-links'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, countDistinct, eq, sql } from 'drizzle-orm'

/** Join of an artist to its visible themes (parental floor applied). */
const visibleThemesJoin = () =>
  and(eq(music.id, musicArtist.musicId), safeMusicFilter())

const staffAliasesSql = () =>
  sql<
    string[] | null
  >`(select array_agg(${staffAlternativeName.name}) from ${staffAlternativeName} where ${staffAlternativeName.staffId} = ${staff.malId})`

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
   * Loads one artist with its posters and the birth date and biography of its staff row.
   *
   * @param id - Internal artist id
   * @returns The row, or `undefined` when the artist does not exist
   * @throws {InfraError} On database failure
   */
  async getArtist(id: number): Promise<ArtistDetailRow | undefined> {
    return wrapDb('[GET_ARTIST_DETAIL]', { id }, async () => {
      const [row] = await db
        .select({
          id: artist.id,
          name: artist.name,
          malId: artist.malId,
          birthday: artist.birthday,
          about: staff.about,
          ownAbout: artist.about,
          aboutUrl: artist.aboutUrl,
          kind: artist.kind,
          country: artist.country,
          formedDate: artist.formedDate,
          formedPrecision: artist.formedPrecision,
          staffName: staff.name,
          staffGivenName: staff.givenName,
          staffFamilyName: staff.familyName,
          staffAliases: staffAliasesSql(),
          staffBirthday: staff.birthday,
          nameNative: artist.nameNative,
          deathDate: artist.deathDate,
          activeFrom: artist.activeFrom,
          activeTo: artist.activeTo,
          staffNameNative: staff.nameNative,
          staffDeathDate: staff.deathDate,
          staffActiveFrom: staff.activeFrom,
          staffActiveTo: staff.activeTo,
          media: artistMediaSql(artist.id),
        })
        .from(artist)
        .leftJoin(staff, eq(staff.malId, artist.malId))
        .where(eq(artist.id, id))
        .limit(1)
      return row
    })
  },

  /**
   * Loads the external links of the artist.
   *
   * @throws {InfraError} On database failure
   */
  async getLinks(id: number): Promise<StoredLink[]> {
    return wrapDb('[GET_ARTIST_LINKS]', { id }, async () => {
      return await db
        .select({ site: artistExternalLink.site, url: artistExternalLink.url })
        .from(artistExternalLink)
        .where(eq(artistExternalLink.artistId, id))
        .orderBy(asc(artistExternalLink.site), asc(artistExternalLink.url))
    })
  },

  /**
   * Counts the visible themes of an artist, in total and by type.
   *
   * @param id - Internal artist id
   * @returns Zero counts for an artist without themes
   * @throws {InfraError} On database failure
   */
  async getThemeStats(id: number): Promise<ArtistThemeStatsRow> {
    return wrapDb('[GET_ARTIST_THEME_STATS]', { id }, async () => {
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
    })
  },

  /**
   * Counts the visible themes per anime year (`null` = undated).
   *
   * @param id - Internal artist id
   * @returns One row per year, oldest first, undated last
   * @throws {InfraError} On database failure
   */
  async getThemeYears(id: number): Promise<ArtistYearRow[]> {
    return wrapDb('[GET_ARTIST_THEME_YEARS]', { id }, async () => {
      return await db
        .select({ year: themeYearSql(), themes: countDistinct(music.id) })
        .from(musicArtist)
        .innerJoin(music, visibleThemesJoin())
        .where(eq(musicArtist.artistId, id))
        .groupBy(sql`1`)
        .orderBy(sql`1 asc nulls last`)
    })
  },
}
