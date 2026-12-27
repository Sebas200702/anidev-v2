/**
 * Awards of a person or artist, as the cards of the Awards section show them.
 *
 * @module domains/people/utils/awards/types
 */

/** A stored award name, split where the split is clear. */
export type AwardParts = { body: string; category?: string }

/** What the glyph of a card stands for. */
export type AwardKind = 'trophy' | 'medal' | 'star'

/** One time an award was won; `href` when we hold the work. */
export type AwardWin = { year?: number; work?: string; href?: string }

/** An award by its stored name, with the wins we know of. */
export type AwardItem = { name: string; wins: AwardWin[] }

export type AwardCategory = { name: string; wins: AwardWin[] }

/** One awarding body and what it gave. */
export type AwardGroup = {
  title: string
  kind: AwardKind
  /** Times won: each known win, or one per award without any. */
  count: number
  /** Wins of awards without a category. */
  wins: AwardWin[]
  categories: AwardCategory[]
}
