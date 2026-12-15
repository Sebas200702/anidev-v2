/**
 * Shared classes of the touch controls.
 *
 * @module domains/player/components/TouchControls/styles
 */

/** 48px icon button; press feedback instead of hover, which sticks on touch. */
export const TOUCH_BUTTON =
  'focus-visible:outline-focus grid size-12 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-editorial text-neutral-50 transition-colors active:bg-white/20 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'

/** Fades a part out and takes it out of the focus order. */
export const FADE =
  'transition-[opacity,visibility] duration-150 data-[hidden=true]:invisible data-[hidden=true]:opacity-0 motion-reduce:transition-none'

/** Icon props of the top bar. */
export const TOUCH_ICON = {
  className: 'size-6',
  strokeWidth: 1.75,
  'aria-hidden': true,
} as const
