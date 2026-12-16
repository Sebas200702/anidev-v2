/**
 * Class lists shared by the server-rendered rows and the hydration script.
 *
 * @module domains/manga/components/manga-chapter-list/constants
 * @remarks
 * Rows follow the mockup `.chap` (FIG. 01): bordered raised bar, mono number
 * column in brand tint, semibold title, mono page count on the right.
 */

export const CHAPTER_ROW_CLASS =
  'pr-14 border-border bg-surface-raised text-on-surface hover:border-border-strong hover:bg-surface-overlay focus-visible:outline-focus rounded-editorial flex min-h-12 items-center gap-4 border px-4 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2'

export const CHAPTER_NUMBER_CLASS =
  'font-label text-brand-300 min-w-20 text-xs font-normal tracking-[0.14em] uppercase'

/** The row's `<li>`: the add-to-queue button sits over the bar's right end. */
export const CHAPTER_ITEM_CLASS = 'relative'

/** Position of the add-to-queue button inside the row. */
export const CHAPTER_QUEUE_CLASS = 'absolute top-1/2 right-1.5 -translate-y-1/2'

export const CHAPTER_PAGES_CLASS =
  'font-label text-[11px] font-normal tracking-[0.14em] text-neutral-400 uppercase'

/** Right-hand group of the row: release date and page count. */
export const CHAPTER_META_CLASS = 'ml-auto flex shrink-0 items-center gap-3'

export const CHAPTER_DATE_CLASS =
  'font-label hidden text-[11px] font-normal tracking-[0.14em] text-neutral-400 uppercase sm:inline'

/** Volume cover thumbnail (2:3-ish, decorative: the row text names it). */
export const CHAPTER_THUMB_CLASS =
  'bg-surface-overlay h-10 w-7 shrink-0 rounded-sm object-cover'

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
