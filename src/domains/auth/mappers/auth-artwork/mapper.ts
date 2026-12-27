/**
 * Maps a featured-anime slide to a background of the sign-in pages.
 *
 * @module domains/auth/mappers/auth-artwork/mapper
 */
import type { CarouselItem } from '@anime/types'
import { buildCatalogHref } from '@utils/entity-route'
import { toSizedMediaUrl } from '@utils/media-variant'
import type { AuthArtworkSlide } from './types'
import { withMediaRevision } from '@utils/media-revision'

/** Twice the widest poster slot (76 px), for dense screens. */
const POSTER_WIDTH = 152

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()

export const mapAuthArtwork = (
  item: Omit<CarouselItem, 'bannerPool'>
): AuthArtworkSlide => ({
  title: item.title,
  titleEnglish: item.titleEnglish || null,
  titleJapanese: item.titleJapanese || null,
  href: buildCatalogHref('anime', item.malId, item.title),
  bannerUrl: item.bannerImage,
  posterUrl: toSizedMediaUrl(
    withMediaRevision(`/media/anime/${item.malId}/poster/small`),
    POSTER_WIDTH
  ),
  score: item.score > 0 ? String(item.score) : undefined,
  season:
    item.year > 0 && item.season !== 'Unknown'
      ? `${capitalize(item.season)} ${item.year}`
      : undefined,
})
