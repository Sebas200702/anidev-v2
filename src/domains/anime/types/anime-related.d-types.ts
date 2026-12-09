/**
 * Related-work card shown on the anime detail page.
 *
 * @module domains/anime/types/anime-related
 */
import type { AnimeCard } from './anime-card.d-types'

/** One related anime with the relation label it was listed under. */
export interface AnimeRelatedCard {
  /** Relation label, normalized to sentence case (e.g. `Side story`). */
  relation: string
  anime: AnimeCard
}
