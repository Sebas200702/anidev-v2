/**
 * Props of the shelf rail.
 *
 * @module shared/components/shelf-rail/types
 */
import type { SHELF_RAIL_COLUMNS } from './constants'

/** Props of {@link ShelfRail}. */
export interface ShelfRailProps {
  /** Id of the heading; the section is labelled by it. */
  headingId: string
  title: string
  /** Japanese name behind the heading. */
  kanji?: string
  /** Era chip next to the controls (`2013–2019`). */
  detail?: string
  /** Filtered search with the full category. */
  viewAllHref?: string
  /** Card shape, which sets how many whole cards fit per page (default `poster`). */
  shape?: keyof typeof SHELF_RAIL_COLUMNS
}
