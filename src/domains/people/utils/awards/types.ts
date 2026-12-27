/**
 * Awards of a person or artist, as the cards of the Awards section show them.
 *
 * @module domains/people/utils/awards/types
 */

/** A stored award name, split where the split is clear. */
export type AwardParts = { body: string; category?: string }

/** What the glyph of a card stands for. */
export type AwardKind = 'trophy' | 'medal' | 'star'

/** One awarding body and what it gave. */
export type AwardGroup = {
  title: string
  kind: AwardKind
  /** Awards of this body, categories or not. */
  count: number
  categories: string[]
}
