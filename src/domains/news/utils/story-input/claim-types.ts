/**
 * One fact with what is known of it.
 *
 * @module domains/news/utils/story-input/claim-types
 */
import type { DatedFact, Song } from './types'

/** What the scraper read: the news, known before, or not clear. */
export const NOVELTIES = ['background', 'new', 'unknown'] as const
export type Novelty = (typeof NOVELTIES)[number]

export type ClaimValue =
  | { kind: 'cast' | 'staff' | 'studio' | 'trailer'; text: string }
  | { kind: 'song'; song: Song }
  | { kind: 'stream'; service: string; region: string }
  | { kind: 'date'; date: DatedFact }

/** One fact, whoever tells it. */
export type Claim = ClaimValue & {
  novelty: Novelty
  /** The outlets that give this very value. */
  outlets: string[]
  /** Our catalog holds it for the entry the news is about. */
  isHeld?: boolean
}
