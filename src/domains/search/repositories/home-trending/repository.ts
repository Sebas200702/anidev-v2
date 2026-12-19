/**
 * Data access for the home trending dossier.
 *
 * @module domains/search/repositories/home-trending/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import type { SQL } from 'drizzle-orm'
import { magazinePickSql, studioPickSql } from './sql-companies'
import { animePickSql, mangaPickSql, musicPickSql } from './sql-media'
import { artistPickSql, characterPickSql, staffPickSql } from './sql-people'
import type {
  TrendingAnimeRow,
  TrendingArtistRow,
  TrendingCharacterRow,
  TrendingMagazineRow,
  TrendingMangaRow,
  TrendingMusicRow,
  TrendingStaffRow,
  TrendingStudioRow,
} from '@search/types/home-trending-repository-types'

/** First row of `query`, or `undefined` when it finds nothing. */
const firstRow = async <Row extends Record<string, unknown>>(
  pick: string,
  query: SQL
): Promise<Row | undefined> => {
  return wrapDb('[HOME_TRENDING]', { pick }, async () => {
    const { rows } = await db.execute<Row>(query)
    return rows[0] as Row | undefined
  })
}

/**
 * Repository of the #1 record of each catalog, ranked by catalog
 * statistics (popularity, favorites, credits on the most popular titles).
 *
 * @remarks
 * One query per pick: every list (authors, series, voices, works) is
 * aggregated to JSON inside it. Each method resolves `undefined` when the
 * catalog has no candidate.
 *
 * @throws {InfraError} On database failure (`[HOME_TRENDING]`)
 */
export const homeTrendingRepository = {
  /** Most popular airing anime with a banner (else most popular overall). */
  getAnime: () => firstRow<TrendingAnimeRow>('anime', animePickSql()),

  /** Most popular publishing manga (else most popular overall). */
  getManga: () => firstRow<TrendingMangaRow>('manga', mangaPickSql()),

  /** Most favorited character with a portrait. */
  getCharacter: () =>
    firstRow<TrendingCharacterRow>('character', characterPickSql()),

  /**
   * First opening of an anime.
   *
   * @param animeId - MAL id of the anime pick
   */
  getMusic: (animeId: number) =>
    firstRow<TrendingMusicRow>('music', musicPickSql(animeId)),

  /** Artist with the most theme songs on the most popular anime. */
  getArtist: () => firstRow<TrendingArtistRow>('artist', artistPickSql()),

  /** Studio with the most titles among the most popular anime. */
  getStudio: () => firstRow<TrendingStudioRow>('studio', studioPickSql()),

  /** Magazine running the most series among the most popular manga. */
  getMagazine: () =>
    firstRow<TrendingMagazineRow>('magazine', magazinePickSql()),

  /** Person with the most key credits on the most popular anime. */
  getStaff: () => firstRow<TrendingStaffRow>('staff', staffPickSql()),
}
