/**
 * Notable works of a person, matched against their own credits.
 *
 * @module domains/people/utils/notable-works/types
 */
import type { PersonCredit } from '@people/types'

/** A credited work with every title the catalog holds for it. */
export type CreditTitleRow = {
  medium: 'anime' | 'manga'
  malId: number
  title: string
  titleEnglish: string | null
  titleJapanese: string | null
  synonyms: string[] | null
  type: string | null
  year: number | null
  score: number | null
  members: number | null
  /** Staff role texts, plus `Voice Main`… for a voiced character. */
  positions: string[]
}

/** A notable work the catalog holds. */
export type NotableWork = PersonCredit & { type: string | null }

/** Poster cards, and the names no credit answers to. */
export type NotableWorks = { cards: NotableWork[]; others: string[] }
