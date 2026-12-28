/**
 * Types of the anime pick service.
 *
 * @module domains/anime/services/anime-pick/types
 */
import type { AnimeCard, AnimePickFact } from '@anime/types'

/** Three anime and what their turned cards show. */
export interface AnimeHand {
  items: AnimeCard[]
  facts: AnimePickFact[]
}
