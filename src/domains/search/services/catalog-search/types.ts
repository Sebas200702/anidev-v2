/**
 * Types of the catalog search service.
 *
 * @module domains/search/services/catalog-search/types
 */
import type { z } from 'zod'
import type { AnimeCard } from '@anime/types'
import type { MangaCard } from '@manga/types'
import type { ArtistCard, MusicCard } from '@music/types'
import type { CharacterCard, PersonCard } from '@people/types'
import type { catalogSearchQuerySchema } from '@search/schemas/catalog-search-schema'
import type {
  animeSearchCardSchema,
  artistSearchCardSchema,
  characterSearchCardSchema,
  magazineSearchCardSchema,
  mangaSearchCardSchema,
  searchVoiceActorSchema,
  staffSearchCardSchema,
  studioSearchCardSchema,
} from '@search/schemas/catalog-search-card-schema'

/** Validated catalog search parameters. */
export type CatalogSearchQuery = z.infer<typeof catalogSearchQuerySchema>

/**
 * One page of cards as the catalog services return it (studios and
 * magazines already complete, the rest before enrichment).
 */
export type CatalogSearchCardsPage =
  | { type: 'anime'; list: AnimeCard[]; total: number }
  | { type: 'manga'; list: MangaCard[]; total: number }
  | { type: 'music'; list: MusicCard[]; total: number }
  | { type: 'characters'; list: CharacterCard[]; total: number }
  | { type: 'artists'; list: ArtistCard[]; total: number }
  | { type: 'staff'; list: PersonCard[]; total: number }
  | { type: 'studios'; list: StudioSearchCard[]; total: number }
  | { type: 'magazines'; list: MagazineSearchCard[]; total: number }

export type AnimeSearchCard = z.infer<typeof animeSearchCardSchema>
export type MangaSearchCard = z.infer<typeof mangaSearchCardSchema>
export type CharacterSearchCard = z.infer<typeof characterSearchCardSchema>
export type StaffSearchCard = z.infer<typeof staffSearchCardSchema>
export type StudioSearchCard = z.infer<typeof studioSearchCardSchema>
export type MagazineSearchCard = z.infer<typeof magazineSearchCardSchema>
export type ArtistSearchCard = z.infer<typeof artistSearchCardSchema>
export type SearchVoiceActor = z.infer<typeof searchVoiceActorSchema>

/** One page of enriched results of the searched catalog. */
export type CatalogSearchResult =
  | { type: 'anime'; list: AnimeSearchCard[]; total: number }
  | { type: 'manga'; list: MangaSearchCard[]; total: number }
  | { type: 'music'; list: MusicCard[]; total: number }
  | { type: 'characters'; list: CharacterSearchCard[]; total: number }
  | { type: 'artists'; list: ArtistSearchCard[]; total: number }
  | { type: 'staff'; list: StaffSearchCard[]; total: number }
  | { type: 'studios'; list: StudioSearchCard[]; total: number }
  | { type: 'magazines'; list: MagazineSearchCard[]; total: number }
