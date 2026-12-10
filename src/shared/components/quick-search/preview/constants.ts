/**
 * Constants of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview/constants
 * @remarks
 * Every Tailwind class is written out in full here so the scanner emits it.
 */
import type { StripShape } from './types'

/** Pause after the active row changes before its extras are fetched (ms). */
export const QUICK_SEARCH_PREVIEW_DEBOUNCE_MS = 150

/** Endpoint of the per-catalog preview extras. */
export const QUICK_SEARCH_PREVIEW_ENDPOINT = '/api/search/preview'

/** Genre chips shown before the `+N` overflow chip. */
export const QUICK_SEARCH_PREVIEW_GENRE_LIMIT = 3

/** Most facts the two-column grid shows. */
export const QUICK_SEARCH_PREVIEW_FACT_LIMIT = 4

/** Short month names of the preview dates (`Sep ’23`). */
export const QUICK_SEARCH_PREVIEW_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

/** Label of a song type code. */
export const QUICK_SEARCH_PREVIEW_SONG_TYPES: Record<string, string> = {
  OP: 'Opening',
  ED: 'Ending',
}

/** Viewports that show the panel (Tailwind `sm`); others skip the fetch. */
export const QUICK_SEARCH_PREVIEW_MEDIA = '(min-width: 40rem)'

/** Classes of the primary preview action (`Open`). */
export const QUICK_SEARCH_PREVIEW_PRIMARY_ACTION =
  'button-primary min-w-0 flex-1 whitespace-nowrap'

/** Classes of the secondary preview actions. */
export const QUICK_SEARCH_PREVIEW_SECONDARY_ACTION =
  'button-secondary min-w-0 flex-1 whitespace-nowrap'

/** Season meta part of an anime row (`FALL 2023`). */
export const QUICK_SEARCH_PREVIEW_SEASON =
  /^(?:WINTER|SPRING|SUMMER|FALL) \d{4}$/

/** Episode-count meta part of an anime row (`28 EP`). */
export const QUICK_SEARCH_PREVIEW_EPISODES = /^(\d+) EP$/

/** Leading ISO date of an API value (`2023-09-29…`). */
export const QUICK_SEARCH_PREVIEW_ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/

/** Magazine wordmark size by the most characters it fits. */
export const QUICK_SEARCH_PREVIEW_WORDMARK_SIZES = [
  [6, 'text-[64px]'],
  [10, 'text-[44px]'],
  [16, 'text-[30px]'],
] as const

/** Frame of the preview hero. */
export const QUICK_SEARCH_PREVIEW_HERO =
  'border-border bg-surface-raised rounded-editorial relative h-36 shrink-0 [@media(max-height:820px)]:h-30 overflow-hidden border'

/** Offset accent shadow of a hero image. */
const SHADOW = 'shadow-[3px_3px_0_0_var(--color-editorial-accent)]'

/** Hero image classes per artwork shape. */
export const QUICK_SEARCH_PREVIEW_HERO_IMAGES: Record<
  'poster' | 'book' | 'disc' | 'cover',
  string
> = {
  poster: `border-border-strong bg-surface-overlay rounded-editorial absolute bottom-2.75 left-2.75 h-30.5 w-20.5 border object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15 ${SHADOW}`,
  book: `border-border-strong bg-surface-overlay rounded-editorial absolute bottom-2.75 left-2.75 h-30.5 w-20.5 border border-l-4 border-l-neutral-600 object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15 ${SHADOW}`,
  disc: `bg-surface-overlay absolute top-1/2 left-1/2 size-26 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neutral-600 object-cover [@media(max-height:820px)]:size-20 ${SHADOW}`,
  cover: `border-border-strong bg-surface-overlay absolute top-2.75 left-2.75 size-30.5 rounded-md border object-cover [@media(max-height:820px)]:size-22.5 ${SHADOW}`,
}

/** Genre chip classes. */
export const QUICK_SEARCH_PREVIEW_CHIP =
  'font-label border-border-strong bg-surface rounded-editorial inline-flex items-center border px-1.75 py-0.5 text-[10px] tracking-[0.14em] whitespace-nowrap text-neutral-200 uppercase'

/** Strip image classes per thumbnail shape. */
export const QUICK_SEARCH_PREVIEW_STRIP_IMAGES: Record<StripShape, string> = {
  poster:
    'border-border bg-surface-overlay rounded-editorial h-21 w-full border object-cover',
  book: 'border-border bg-surface-overlay rounded-editorial h-21 w-full border border-l-3 border-l-neutral-600 object-cover',
  round:
    'border-border bg-surface-overlay size-16 self-center rounded-full border object-cover',
}

/** Magazine status bar segments: preview key, colour, legend label. */
export const QUICK_SEARCH_PREVIEW_STATUS_SEGMENTS = [
  ['publishing', 'bg-success', 'Publishing'],
  ['finished', 'bg-editorial-accent', 'Finished'],
  ['hiatus', 'bg-warning', 'Hiatus'],
] as const
