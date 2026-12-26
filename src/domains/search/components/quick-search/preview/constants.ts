/**
 * Constants of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/constants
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

/** Viewports that show the panel (Tailwind `sm`); others skip the fetch. */
export const QUICK_SEARCH_PREVIEW_MEDIA = '(min-width: 40rem)'

/** Classes of the primary preview action (`Open`). */
export const QUICK_SEARCH_PREVIEW_PRIMARY_ACTION =
  'button-primary min-w-0 flex-1 whitespace-nowrap'

/** Classes of the secondary preview actions. */
export const QUICK_SEARCH_PREVIEW_SECONDARY_ACTION =
  'button-secondary min-w-0 flex-1 whitespace-nowrap'

/** Magazine wordmark size by the most characters it fits. */
export const QUICK_SEARCH_PREVIEW_WORDMARK_SIZES = [
  [6, 'text-64'],
  [10, 'text-44'],
  [16, 'text-30'],
] as const

/** Frame of the preview hero. */
export const QUICK_SEARCH_PREVIEW_HERO =
  'border-border bg-surface-raised rounded-editorial relative h-36 shrink-0 [@media(max-height:820px)]:h-30 overflow-hidden border'

/** Hero image classes per artwork shape. */
export const QUICK_SEARCH_PREVIEW_HERO_IMAGES: Record<
  'poster' | 'book' | 'disc' | 'cover',
  string
> = {
  poster: `border-border-strong bg-surface-overlay rounded-editorial absolute bottom-2.75 left-2.75 h-30.5 w-20.5 border object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15`,
  book: `border-border-strong bg-surface-overlay rounded-editorial manga-spine absolute bottom-2.75 left-2.75 h-30.5 w-20.5 border object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15`,
  disc: `bg-surface-overlay absolute top-1/2 left-1/2 h-30.5 w-20.5 -translate-x-1/2 -translate-y-1/2 rounded-editorial border-2 border-neutral-600 object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15`,
  cover: `border-border-strong bg-surface-overlay absolute top-2.75 left-2.75 size-30.5 rounded-lg border object-cover [@media(max-height:820px)]:size-22.5`,
}

/** Genre chip classes. */
export const QUICK_SEARCH_PREVIEW_CHIP =
  'font-label border-border-strong bg-surface rounded-editorial inline-flex items-center border px-1.75 py-0.5 text-10 tracking-[0.14em] whitespace-nowrap text-neutral-200 uppercase'

/** Strip image classes per thumbnail shape. */
export const QUICK_SEARCH_PREVIEW_STRIP_IMAGES: Record<StripShape, string> = {
  poster:
    'border-border bg-surface-overlay rounded-editorial h-21 w-full border object-cover',
  book: 'border-border bg-surface-overlay rounded-editorial manga-spine h-21 w-full border object-cover',
  round:
    'border-border bg-surface-overlay rounded-editorial h-21 w-14 self-center border portrait-crop',
}

/** Magazine status bar segments: preview key, colour, legend label. */
export const QUICK_SEARCH_PREVIEW_STATUS_SEGMENTS = [
  ['publishing', 'bg-success', 'Publishing'],
  ['finished', 'bg-editorial-accent', 'Finished'],
  ['hiatus', 'bg-warning', 'Hiatus'],
] as const
