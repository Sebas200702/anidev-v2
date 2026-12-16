/**
 * Types of the home feature copy.
 *
 * @module domains/anime/utils/anime-feature-view/types
 */

/** Printed facts of a featured anime; absent facts are `undefined`. */
export interface AnimeFeatureView {
  /** `Spring 2013`. */
  seasonLabel?: string
  /** `TV · 25 eps`. */
  formatLabel?: string
  /** `4.1M`. */
  membersLabel?: string
  /** Synopsis without MAL credit lines. */
  synopsis: string
  /** `Action / Drama`. */
  genreLabel: string
}
