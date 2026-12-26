/**
 * Maps anime rows, media assets and taxonomy into carousel slides.
 *
 * @module domains/anime/mappers/anime-carousel/mapper
 */
import { ARTWORK_MIN_SIZE, CAROUSEL_BACKDROP_TYPES } from '@anime/constants'
import type { CarouselItem } from '@anime/types'
import { slugify } from '@utils/string'
import {
  buildAnimeAssetUrl,
  buildArtworkPool,
  buildBackdropUrl,
  pickBestAsset,
} from './assets'
import { premiereOf } from './premiere'
import type { MapCarouselItemInput } from './types'

/**
 * Builds one carousel slide.
 *
 * @param input - Anime row plus its media assets and genres
 * @returns A {@link CarouselItem} with proxied media URLs
 *
 * @remarks
 * Missing artwork yields an empty string rather than a broken URL, and null
 * numerics fall back to `0` so the slide always validates.
 *
 * @example
 * ```typescript
 * const slide = mapCarouselItem({ anime, media, genres })
 * ```
 */
export const mapCarouselItem = ({
  anime,
  media,
  genres,
}: MapCarouselItemInput): CarouselItem => ({
  malId: anime.malId,
  title: anime.title,
  titleEnglish: anime.titleEnglish || null,
  titleJapanese: anime.titleJapanese || null,
  clearLogo: buildAnimeAssetUrl(
    anime.malId,
    'clearlogo',
    pickBestAsset(media, 'clearlogo')
  ),
  bannerImage: buildBackdropUrl(anime.malId, media),
  bannerPool: buildArtworkPool(
    anime.malId,
    media,
    CAROUSEL_BACKDROP_TYPES,
    ARTWORK_MIN_SIZE.backdrop
  ),
  description: anime.synopsis ?? '',
  genres: genres.map((genre) => ({
    malId: genre.malId,
    name: genre.name,
    url: `/search/anime/genre-${encodeURIComponent(slugify(genre.name))}`,
  })),
  score: anime.score ?? 0,
  year: anime.year ?? 0,
  season: anime.season ?? 'Unknown',
  ...premiereOf(anime),
})
