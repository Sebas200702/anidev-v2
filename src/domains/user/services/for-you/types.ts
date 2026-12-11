/**
 * Types of the "For you" recommendation.
 *
 * @module domains/user/services/for-you/types
 */
import type { MusicCard } from '@music/types'

/** `personalized` from the user's taste; `popular` when there is none. */
export interface ForYou {
  source: 'personalized' | 'popular'
  tracks: MusicCard[]
}
