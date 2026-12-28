/**
 * Props of the shelf rail.
 *
 * @module shared/components/shelf-rail/types
 */
import type { SectionViewAllVariant } from '@components/section-view-all/types'
import type { SHELF_RAIL_COLUMNS } from './constants'

/** Props of {@link ShelfRail}. */
export interface ShelfRailProps {
  /** Id of the heading; the section is labelled by it. */
  headingId: string
  title: string
  /** Japanese name behind the heading. */
  kanji?: string
  /** Era note beside the title (`2013–2019`). */
  detail?: string
  /** Filtered search with the full category. */
  viewAllHref?: string
  viewAllVariant?: SectionViewAllVariant
  /** Text of the "View all" link (see {@link SectionHeading}). */
  viewAllLabel?: string
  /** Plain tally beside the title (`88 manga`). */
  count?: string
  /** Heading size (see {@link SectionHeading}). */
  size?: 'md' | 'lg'
  /** Card shape, which sets how many whole cards fit per page (default `poster`). */
  shape?: keyof typeof SHELF_RAIL_COLUMNS
}

/** The scroll figures of a rail's track. */
export interface RailMetrics {
  scrollLeft: number
  scrollWidth: number
  clientWidth: number
}

/** Where a rail stands, see {@link getRailState}. */
export interface RailState {
  /** 0 at the start, 1 at the end. */
  progress: number
  atStart: boolean
  atEnd: boolean
}
