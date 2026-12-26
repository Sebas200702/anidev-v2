/**
 * Types of the printed-media page payload.
 *
 * @module domains/manga/services/manga-page/types
 */
import type { AnimeCard, AnimeCharacter, AnimeStaff } from '@anime/types'
import type { MangaGalleryItem } from '@manga/mappers/manga-gallery'
import type { MangaRelatedWork } from '@manga/mappers/manga-related'
import type { ReadingOrderEntry } from '@manga/mappers/reading-order'
import type { MangaPublicationRow } from '@manga/repositories/manga-catalog'
import type { MangaFullDetails } from '@manga/types'

/** Everything the manga page renders. */
export interface MangaPage {
  full: MangaFullDetails
  /** Banner of the hero; absent when no image exists for the work. */
  backdropUrl?: string
  characters: AnimeCharacter[]
  staff: AnimeStaff[]
  /** Anime the work relates to (adaptations), shown before the manga. */
  relatedAnime: AnimeCard[]
  /** Related printed works, closest relation first. */
  relatedWorks: MangaRelatedWork[]
  /** Sequel / prequel chain in publication order; `[]` for a single title. */
  readingOrder: ReadingOrderEntry[]
  /** Batch-ingested publication facts; absent until the work is ingested. */
  publication?: MangaPublicationRow
  /** Banners, volume covers and other images of the Media tab. */
  media: MangaGalleryItem[]
}
