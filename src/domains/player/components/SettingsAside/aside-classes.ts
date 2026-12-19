/**
 * Class names of the player's side panels: placement, motion and the scrim.
 *
 * @module domains/player/components/SettingsAside/aside-classes
 * @remarks Settings and the fullscreen queue share one placement: a narrow
 * full-height column on the right, above every control. Full height matters
 * in landscape, where a phone is only ~390px tall.
 */

/** Icon button of a panel header (back, close): 40px, 44px under a finger. */
export const PANEL_BUTTON =
  'focus-visible:outline-focus grid size-10 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-veil/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 pointer-coarse:size-11'

/** Surface of every panel. */
export const PANEL_SURFACE =
  'bg-surface pointer-events-auto m-0 flex flex-col overflow-hidden border-border-strong p-0 text-inherit shadow-2xl focus-visible:outline-none'

const COLUMN =
  'absolute inset-y-0 right-0 left-auto h-auto max-h-none w-85 max-w-[88%] border-0 border-l'

/**
 * Over the fullscreen picture: above the bars (`z-30`). On a phone held
 * upright it becomes a bottom sheet, so the video stays in view.
 */
export const FULLSCREEN_PANEL = `${COLUMN} z-40 max-md:portrait:top-auto max-md:portrait:left-0 max-md:portrait:max-h-[62%] max-md:portrait:w-full max-md:portrait:max-w-none max-md:portrait:border-t max-md:portrait:border-l-0`

/** Dims the picture behind a fullscreen panel; a press on it closes it. */
export const FULLSCREEN_SCRIM =
  'pointer-events-auto absolute inset-0 z-40 bg-shade/30'

/** Enter or leave animation of the panel. */
export const motionClass = (isSheet?: boolean, isClosing?: boolean): string => {
  const shape = isSheet ? 'sheet' : 'aside'
  return `animate-${shape}-${isClosing ? 'out' : 'in'}`
}

/** Placement: page sheet on phones, fullscreen panel, or column in the dock. */
export const placementClass = (
  isSheet?: boolean,
  isFullscreen?: boolean
): string => {
  if (isSheet)
    return 'fixed inset-x-0 bottom-0 z-40 max-h-[72dvh] w-full max-w-none border-0 border-t landscape:top-0 landscape:left-auto landscape:max-h-none landscape:w-85 landscape:border-t-0 landscape:border-l'
  return isFullscreen ? FULLSCREEN_PANEL : `${COLUMN} z-20`
}

export const scrimClass = (
  isSheet?: boolean,
  isClosing?: boolean,
  isFullscreen?: boolean
): string => {
  const motion = isClosing
    ? 'animate-scrim-out pointer-events-none'
    : 'animate-scrim-in'
  if (isFullscreen && !isSheet) return `${FULLSCREEN_SCRIM} ${motion}`
  const layer = isSheet ? 'fixed inset-0 z-40' : 'absolute inset-0 z-20'
  return `pointer-events-auto bg-shade/30 ${layer} ${motion}`
}
