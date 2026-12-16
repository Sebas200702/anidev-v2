/**
 * Class strings shared by the player tickets and their menus.
 *
 * @module domains/player/components/TicketMenu/styles
 */

/**
 * Compact ticket: 36px, 2px border, mono caps; icon plus value only, the
 * label lives in `aria-label` and `title`. Inside a `data-tickets="bare"`
 * row (the fullscreen bars) the border turns transparent (kept in layout so
 * nothing shifts) and hover, focus ring and open state stay visible.
 */
export const TICKET_CLASS =
  'group/tk font-label focus-visible:outline-focus tap-target inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 border-neutral-500 px-3 text-[11px] tracking-[0.16em] text-neutral-50 uppercase transition-colors hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 aria-expanded:border-brand-300 aria-expanded:bg-brand-950 aria-expanded:text-editorial-ink aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:border-neutral-500 [[data-tickets=bare]_&]:border-transparent! [[data-tickets=bare]_&]:hover:bg-white/10'

/** Quiet 36px icon button. */
export const QUIET_CLASS =
  'focus-visible:outline-focus tap-target grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:text-editorial-ink disabled:cursor-not-allowed disabled:opacity-40'

/** Menu panel opened by a ticket; position comes from `getMenuPositionClass`. */
export const MENU_CLASS =
  'bg-surface-overlay absolute z-20 flex max-h-[60dvh] min-w-60 flex-col overflow-y-auto rounded-editorial border-2 border-neutral-500 py-2'

/** Section heading inside a menu. */
export const MENU_HEADING_CLASS =
  'font-label mt-1 border-t border-neutral-800 px-4 pt-2 pb-1 text-[10px] tracking-[0.2em] text-neutral-400 uppercase first:mt-0 first:border-t-0'
