/**
 * Maps a magazine search row to its card.
 *
 * @module domains/search/mappers/magazine-card/mapper
 */
import { toProducerLogoUrl } from '@search/mappers/studio-card'
import type { MagazineSearchRow } from '@search/repositories/search-producers'
import type { MagazineSearchCard } from '@search/services/catalog-search/types'

/**
 * Maps a {@link MagazineSearchRow} to a {@link MagazineSearchCard}.
 *
 * @remarks `publisher` is not in the catalog (`manga_producer` only holds
 * `serialization` credits), so it is always `null` for now.
 */
export const mapMagazineCard = ({
  malId,
  name,
  works,
  topMangaId,
  topMangaTitle,
  hasLogo,
}: MagazineSearchRow): MagazineSearchCard => ({
  malId,
  name,
  works,
  publisher: null,
  topManga:
    topMangaId != null && topMangaTitle != null
      ? { malId: topMangaId, title: topMangaTitle }
      : null,
  imageUrl: toProducerLogoUrl(malId, hasLogo),
})
