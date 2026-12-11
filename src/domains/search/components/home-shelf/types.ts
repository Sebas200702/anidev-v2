/**
 * Props of the home category shelf.
 *
 * @module domains/search/components/home-shelf/types
 */
import type { AnyHomeShelf } from '@search/services/home-shelves'

/** Props of `HomeShelf`. */
export interface HomeShelfProps {
  shelf: AnyHomeShelf
  /** Position on the page, used for a unique heading id. */
  index: number
}
