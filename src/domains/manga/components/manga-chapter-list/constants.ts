/**
 * Class lists of the chapter loader skeleton.
 *
 * @module domains/manga/components/manga-chapter-list/constants
 */

/** Skeleton row: the chapter row geometry without the interactive states. */
export const SKELETON_ROW_CLASS =
  'skeleton-row border-border bg-surface-raised rounded-editorial flex min-h-12 items-center gap-4 border px-4'

/** Title bar widths, cycled so the placeholder list does not look stamped. */
export const SKELETON_TITLE_WIDTHS = [
  'w-2/5',
  'w-3/5',
  'w-1/3',
  'w-1/2',
  'w-2/3',
  'w-1/4',
] as const
