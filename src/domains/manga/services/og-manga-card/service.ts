/**
 * Manga data of an Open Graph card.
 *
 * @module domains/manga/services/og-manga-card/service
 */
import { cacheGet } from '@lib/cache'
import { mangaDetailCacheKeys } from '@manga/cache/manga-detail'
import { mangaNotFound } from '@manga/errors/manga-not-found-error'
import { mapMangaToFullDetails } from '@manga/mappers/manga-full'
import { mangaDetailsRepository } from '@manga/repositories/manga-details'
import { mangaTaxonomyRepository } from '@manga/repositories/manga-taxonomy'
import type { MangaFullDetails } from '@manga/types'

/**
 * Loads only what a card prints, as the same {@link MangaFullDetails} shape
 * the page builds.
 *
 * @remarks A page visit leaves the full payload in Dragonfly; a hit there
 * costs no query. On a miss the card reads the work row and its genres (2
 * queries) and maps them with the page's own mapper, leaving cast, staff,
 * publishers, relations, links and synonyms empty: the 12-query full payload
 * (with the 31 ms voice-actor lookup) is never built for a card.
 */
export const ogMangaCardService = {
  /**
   * @param mangaId - MyAnimeList id of the work
   * @param options - `withGenres` is `false` on tab cards (genres hidden)
   * @throws {DomainError} `MANGA_NOT_FOUND` for a missing or adult work
   * @throws {InfraError} When the database fails
   */
  async getCard(
    mangaId: number,
    { withGenres = true }: { withGenres?: boolean } = {}
  ): Promise<MangaFullDetails> {
    const cached = await cacheGet<MangaFullDetails>(
      mangaDetailCacheKeys.full(mangaId)
    )
    if (cached) return cached
    const work = await mangaDetailsRepository.getManga(mangaId)
    if (!work) throw mangaNotFound(mangaId)
    const genres = withGenres
      ? await mangaTaxonomyRepository.getGenres(mangaId)
      : []
    return mapMangaToFullDetails({
      work,
      genres,
      themes: [],
      demographics: [],
      characters: [],
      voiceActors: [],
      staff: [],
      publishers: [],
      related: [],
      externalLinks: [],
      synonyms: [],
    })
  },
}
