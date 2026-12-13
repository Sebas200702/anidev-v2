/**
 * Class strings of the fullscreen reader chrome (mockup FIG. 09).
 *
 * @module domains/player/components/MangaReader/immersive-styles
 */

/** 44px icon button of the top bar and the bottom row. */
export const ICON_BUTTON =
  'focus-visible:outline-focus rounded-editorial relative grid size-11 shrink-0 cursor-pointer place-items-center text-neutral-50 hover:bg-white/10 focus-visible:-outline-offset-2 focus-visible:outline-2 aria-pressed:text-brand-300 aria-pressed:after:bg-brand-700 aria-pressed:after:absolute aria-pressed:after:inset-x-2 aria-pressed:after:bottom-0.5 aria-pressed:after:h-[3px] disabled:cursor-not-allowed disabled:opacity-40'

/** 44px text button (language, fit): label muted, value bright. */
export const LABEL_BUTTON =
  'focus-visible:outline-focus rounded-editorial font-label inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3 text-[11px] tracking-[0.14em] whitespace-nowrap text-neutral-400 uppercase hover:bg-white/10 aria-expanded:bg-white/10 focus-visible:-outline-offset-2 focus-visible:outline-2 max-sm:px-2'

/** Top scrim: near solid black, fading out (scrim-solid, shared-patterns 7). */
export const TOP_SCRIM =
  'absolute inset-x-0 top-0 z-10 flex h-16 items-start gap-1 bg-linear-to-b from-black/90 from-80% to-transparent px-4 pt-3 max-sm:px-2 max-sm:pt-2'

/** Bottom scrim. */
export const BOTTOM_SCRIM =
  'absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-black/90 from-85% to-transparent px-4 pt-10 pb-2 max-sm:px-2 max-sm:pt-8 max-sm:pb-2.5'
