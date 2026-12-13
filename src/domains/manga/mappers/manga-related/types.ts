/**
 * Types of the printed-media relations mapper.
 *
 * @module domains/manga/mappers/manga-related/types
 */
import type { MangaCard } from '@manga/types'

/** A related printed work with the relation label shown above its card. */
export interface MangaRelatedWork {
  relation: string
  manga: MangaCard
}

/** Relations sorted into the entity each row really points at. */
export interface ClassifiedRelations {
  /** MAL ids of the anime the work relates to, in display order. */
  animeIds: number[]
  /** Related printed works, closest relation first. */
  works: MangaRelatedWork[]
}
