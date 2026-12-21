/**
 * Constants of the quick-search row renderer.
 *
 * @module domains/search/components/quick-search/render/constants
 * @remarks
 * Every Tailwind class is written out in full here so the scanner emits it.
 * SVG paths are constant markup (never API text).
 */
import type { QuickSearchThumb } from '@search/utils/search-rows'

/** SVG paths of the row and preview icons. */
export const ICON_PATHS = {
  star: 'M12 17.75l-6.172 3.245l1.179-6.873l-5-4.867l6.9-1l3.086-6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z',
  play: 'M6 4v16a1 1 0 0 0 1.524 .852l13-8a1 1 0 0 0 0-1.704l-13-8a1 1 0 0 0-1.524 .852z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  chevron: 'M9 6l6 6l-6 6',
}

/** Music store icons, keyed by stream provider. */
export const STORE_ICONS: Record<string, { name: string; path: string }> = {
  spotify: {
    name: 'Spotify',
    path: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 11.973c2.5-1.473 5.5-.973 7.5 .527M9 15c1.5-1 4-1 5 .5M7 9c2-1 6-2 10 .5',
  },
  apple: {
    name: 'Apple Music',
    path: 'M8.286 7.008c-3.216 0-4.286 3.23-4.286 5.92c0 3.229 2.143 8.072 4.286 8.072c1.165-.05 1.799-.538 3.214-.538c1.406 0 1.607 .538 3.214 .538s4.286-3.229 4.286-5.382c-.03-.011-2.649-.434-2.679-3.23c-.02-2.335 2.589-3.179 2.679-3.228c-1.096-1.606-3.162-2.075-3.75-2.152c-1.535-.155-2.729 .807-3.214 .807c-.493 0-1.607-.807-3.75-.807zM12 4a2 2 0 0 0 2-2a2 2 0 0 0-2 2',
  },
  amazon: {
    name: 'Amazon Music',
    path: 'M17 12.5a15.198 15.198 0 0 1-7.37 1.44a14.62 14.62 0 0 1-6.63-2.94M19.5 15c.907-1.411 1.451-3.323 1.5-5c-1.197-.773-2.577-.935-4-1',
  },
}

/** Thumbnail classes per row shape. */
export const ROW_THUMB_CLASSES: Record<QuickSearchThumb, string> = {
  poster: 'h-14 w-10 rounded-lg',
  book: 'h-14 w-10 rounded-lg border-l-4 border-l-neutral-600',
  square: 'size-12 rounded-lg',
  round: 'size-12 rounded-full',
  logo: 'size-12 rounded-editorial bg-neutral-50 [&_img]:object-contain',
}

/** "⋯" icon of the phone store menu. */
export const STORE_MENU_DOTS_PATH =
  'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'

/** Room kept under the button before the menu flips above it, in px. */
export const STORE_MENU_ROOM = 180
/** Gap between the button and its store menu, in px. */
export const STORE_MENU_GAP = 6

/** Clock icon of a history entry. */
export const HISTORY_CLOCK_PATH =
  'M12 8v4l2 2M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5'
