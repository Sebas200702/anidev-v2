/**
 * Types of the quick-search modal.
 *
 * @module shared/components/quick-search/types
 */

/** Catalogs the modal can search (mirrors `GET /api/search?type=`). */
export type QuickSearchType = 'anime' | 'manga' | 'music' | 'characters'

/** One hit, flattened for the list. */
export interface QuickSearchRow {
  /** Unique DOM id, also the `aria-activedescendant` target. */
  id: string
  title: string
  /** Secondary facts joined with " · ". */
  meta: string
  /** Pre-formatted score, when the catalog has one. */
  score?: string
  imageUrl?: string
  /** Where activating the row goes. */
  href: string
}
