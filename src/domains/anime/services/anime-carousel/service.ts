/**
 * Application service for the featured-anime carousel.
 *
 * @module domains/anime/services/anime-carousel/service
 */
import { animeCarouselCache } from '@anime/cache/anime-carousel'
import { CAROUSEL_CANDIDATE_POOL, CAROUSEL_SLIDE_LIMIT } from '@anime/constants'
import { mapCarouselItem } from '@anime/mappers/anime-carousel'
import { animeCarouselRepository } from '@anime/repositories/anime-carousel'
import type {
  Carousel,
  CarouselCriteria,
  CarouselItem,
  CarouselPool,
} from '@anime/types'
import { rotateCarouselItem } from '@anime/utils/rotate-artwork'
import { singleFlight } from '@lib/cache/single-flight'
import type { MediaAsset } from '@media/types'
import { type RandomSource, sampleInOrder } from '@utils/random'
import {
  pickCarouselCriteria,
  relaxCarouselCriteria,
  toCarouselTheme,
} from './selection'
import { loadAnimeArtwork } from './artwork'

/**
 * Loads the most popular eligible anime of a theme, relaxing it (years,
 * then genre) until the pool can fill the carousel.
 *
 * @returns The rows plus the criteria that actually produced them
 */
const loadEligible = async (criteria: CarouselCriteria) => {
  let rows: Awaited<
    ReturnType<typeof animeCarouselRepository.getPopularWithMedia>
  > = []
  let effective = criteria
  for (const step of relaxCarouselCriteria(criteria)) {
    effective = step
    rows = await animeCarouselRepository.getPopularWithMedia(
      CAROUSEL_CANDIDATE_POOL,
      step
    )
    if (rows.length >= CAROUSEL_SLIDE_LIMIT) break
  }
  return { rows, effective }
}

/** Builds a theme's pool: eligibility → two batched fan-outs → mapper. */
const buildPool = async (criteria: CarouselCriteria): Promise<CarouselPool> => {
  const { rows: animeList, effective } = await loadEligible(criteria)
  if (animeList.length === 0) return { criteria: effective, items: [] }

  const { mediaByAnime, genresByAnime } = await loadAnimeArtwork(
    animeList.map((anime) => anime.malId)
  )

  const items: CarouselItem[] = animeList.map((anime) =>
    mapCarouselItem({
      anime,
      media: mediaByAnime[anime.malId] ?? ([] as MediaAsset[]),
      genres: genresByAnime.get(anime.malId) ?? [],
    })
  )
  return { criteria: effective, items }
}

/**
 * Builds the home-page carousel slides, different on every request.
 *
 * @remarks
 * **Draw:** each call picks a theme — one popular genre, plus a broadcast-year
 * window half of the time ({@link pickCarouselCriteria}) — then samples
 * {@link CAROUSEL_SLIDE_LIMIT} slides from that theme's pool of the
 * {@link CAROUSEL_CANDIDATE_POOL} most popular matches. Only well-known
 * anime ({@link CAROUSEL_POPULARITY_CAP}) with banner **and** clear logo are
 * eligible.
 *
 * **Pipeline (cold, ≤ 3 eligibility queries + 2 fan-outs):** eligibility in
 * SQL, relaxed when thin → one batched media fan-out → one batched genre
 * fan-out → {@link mapCarouselItem}.
 *
 * **Cache:** the pool and the criteria that built it, per drawn theme ({@link animeCarouselCache}), for
 * {@link CacheTtl.Long} (86400 s). Sampling runs outside the cache, so a
 * warm cache still serves a new selection on each reload. Each slide's banner
 * is likewise drawn per request from the variants over the size floor
 * ({@link rotateCarouselItem}).
 *
 * @see {@link animeCarouselRepository}
 */
export const animeCarouselService = {
  /**
   * Draws a theme and returns it with a random sample of its slides.
   *
   * @param random - Uniform source; injectable for tests
   * @returns The effective theme (for the slide kicker) and up to
   * {@link CAROUSEL_SLIDE_LIMIT} slides in popularity order; `items` is
   * empty when no anime has the required artwork
   *
   * @throws {InfraError} On repository or cache failures
   *
   * @example
   * ```typescript
   * const { theme, items } = await animeCarouselService.getCarousel()
   * ```
   */
  async getCarousel(random: RandomSource = Math.random): Promise<Carousel> {
    const criteria = pickCarouselCriteria(random)
    // Concurrent misses of one theme share one build.
    const flight = `anime:carousel:${JSON.stringify(criteria)}`
    const pool = await singleFlight(flight, () =>
      animeCarouselCache.wrap(criteria, () => buildPool(criteria))
    )
    return {
      theme: toCarouselTheme(pool.criteria),
      items: sampleInOrder(pool.items, CAROUSEL_SLIDE_LIMIT, random).map(
        (item) => rotateCarouselItem(item, random)
      ),
    }
  },
}
