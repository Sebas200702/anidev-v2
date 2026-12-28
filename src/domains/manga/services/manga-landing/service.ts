/**
 * Application service of the manga landing.
 *
 * @module domains/manga/services/manga-landing/service
 */
import { singleFlight } from '@lib/cache/single-flight'
import { mangaLandingCache, mangaTicketCache } from '@manga/cache/manga-landing'
import {
  LANDING_DEMOGRAPHICS,
  LANDING_MANGA_TYPES,
  mangaLandingRepository,
} from '@manga/repositories/manga-landing'
import type { MangaLanding, ShelfManga } from '@manga/types'
import {
  coverUrl,
  MAGAZINE_CANDIDATES,
  pickMagazines,
  posterUrl,
  toGroups,
  toRanked,
  toShelf,
} from './helpers'
import { loadTodayChapters } from './today'

/** Works listed under "Read it now". */
const READABLE_SHOWN = 6
/** Spines of the closing shelf. */
const SHELF_SPINES = 20

const buildLanding = async (): Promise<MangaLanding> => {
  const [
    readable,
    shelf,
    demographics,
    types,
    finished,
    top,
    pairs,
    magazines,
  ] = await Promise.all([
    mangaLandingRepository.findReadable(READABLE_SHOWN),
    mangaLandingRepository.findShelf(SHELF_SPINES),
    mangaLandingRepository.findDemographics(),
    mangaLandingRepository.findTypes(),
    mangaLandingRepository.findRanked(12, 'finished'),
    mangaLandingRepository.findRanked(8),
    mangaLandingRepository.findPairs(6),
    mangaLandingRepository.findMagazines(MAGAZINE_CANDIDATES),
  ])
  return {
    readable: readable.map((row) => ({
      ...row,
      imageUrl: coverUrl(row.malId, 'small'),
    })),
    shelf: toShelf(shelf),
    demographics: toGroups(demographics, LANDING_DEMOGRAPHICS),
    types: toGroups(types, LANDING_MANGA_TYPES, 'large'),
    finished: toRanked(finished),
    top: toRanked(top),
    pairs: pairs.map(({ mangaId, mangaTitle, animeId, animeTitle }) => ({
      mangaId,
      mangaTitle,
      animeId,
      animeTitle,
      mangaImageUrl: coverUrl(mangaId, 'small'),
      animeImageUrl: posterUrl(animeId),
    })),
    magazines: pickMagazines(magazines),
    author: top[0]
      ? await mangaLandingRepository.findAuthor(top[0].malId)
      : null,
  }
}

export const mangaLandingService = {
  /**
   * @param now - Moment of the render, epoch ms
   * @returns The chapters a viewer can call today's, newest date first
   * @throws {InfraError} On database failure
   */
  getTodayChapters: loadTodayChapters,

  /**
   * @returns Readable works, reader and format groups, ranked lists,
   * adaptations and magazines
   * @throws {InfraError} On database failure
   */
  async getLanding(): Promise<MangaLanding> {
    return singleFlight('manga:landing', () =>
      mangaLandingCache.wrap('all', buildLanding)
    )
  },

  /**
   * @returns The work the AniParty ticket offers, or `undefined` when nothing
   * can be read
   * @throws {InfraError} On database failure
   */
  async getTicketChapter(): Promise<ShelfManga | undefined> {
    const [first] = await mangaTicketCache.wrap('first', async () =>
      toShelf(await mangaLandingRepository.findShelf(1))
    )
    return first
  },
}
