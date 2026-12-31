/**
 * @module domains/news/utils/prune-draft/types
 */
import type { NewsDraft } from '@news/types'

export interface PruneOptions {
  /** Words the sentence of the main claim holds. */
  terms: string[]
  /** Titles of the work, which alone tell no claim apart. */
  names: (string | null)[]
  /** Titles and people a sentence may name to stand by itself. */
  known?: string[]
  /** The template's, already checked; `null` when none may stand. */
  headline: string | null
  /** Of what is left of the body; a shorter one is no article. */
  minWords?: number
}

export type HeldReason = 'headline' | 'main' | 'too-much' | 'too-short'

export type Pruned = { draft: NewsDraft } | { held: HeldReason }
