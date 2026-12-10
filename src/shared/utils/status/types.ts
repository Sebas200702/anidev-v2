/**
 * Types of the catalog status vocabulary.
 *
 * @module shared/utils/status/types
 */

/** One status vocabulary for anime (airing) and manga (publishing). */
export type CatalogStatus =
  | 'airing'
  | 'finished'
  | 'not-yet-aired'
  | 'publishing'
  | 'on-hiatus'
  | 'discontinued'

/** Semantic colour of a status mark; `accent` is `editorial-accent`. */
export type StatusTone = 'success' | 'accent' | 'warning' | 'danger'

/** Shape of a status mark: solid dot, hollow ring (paused) or a cross. */
export type StatusMark = 'dot' | 'ring' | 'cross'

/** Everything a renderer needs to draw a status chip. */
export interface StatusChipParts {
  status: CatalogStatus
  label: string
  tone: StatusTone
  mark: StatusMark
}
