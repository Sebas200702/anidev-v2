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

/** What a source says of the work itself. */
export type AboutKind =
  | 'author'
  /** An earlier work of the author of something new. */
  | 'authorOf'
  | 'illustrator'
  | 'publisher'
  | 'imprint'
  | 'magazine'
  | 'website'
  | 'channel'
  | 'started'
  | 'episodes'
  /** Where a series ends, not a volume that comes out. */
  | 'lastVolume'
  | 'lastChapter'
  | 'ends'
  | 'died'
  | 'age'
  | 'knownFor'

export interface AboutFact {
  kind: AboutKind
  value: string
}

/** One fact, whoever tells it. */
export type Claim = ClaimValue & {
  novelty: Novelty
  /**
   * Background a page gives of this very work (its start, its platform, its
   * main cast): it
   * may be told plainly, only not as announced now.
   */
  isContext?: boolean
  /** The outlets that give this very value. */
  outlets: string[]
  /** Our catalog holds it for the entry the news is about. */
  isHeld?: boolean
}
