/**
 * Class names of the settings aside: placement, motion and the scrim.
 *
 * @module domains/player/components/SettingsAside/aside-classes
 */

/** Square icon button of the header (back, close). */
export const SQUARE =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial border border-border-strong text-neutral-200 transition-colors hover:border-neutral-50 hover:text-neutral-50 focus-visible:outline-2'

/** Enter or leave animation of the panel. */
export const motionClass = (isSheet?: boolean, isClosing?: boolean): string => {
  const shape = isSheet ? 'sheet' : 'aside'
  return `animate-${shape}-${isClosing ? 'out' : 'in'}`
}

/** Placement: a bottom sheet on phones, a side panel otherwise. */
export const placementClass = (
  isSheet?: boolean,
  isOverBar?: boolean
): string => {
  if (isSheet)
    return 'fixed inset-x-0 bottom-0 z-40 max-h-[72dvh] w-full max-w-none rounded-t-editorial border-t'
  const bottom = isOverBar ? 'bottom-28 border-b' : 'bottom-0'
  return `absolute top-0 right-0 left-auto z-20 h-auto max-h-none w-[420px] max-w-[88%] border-l ${bottom}`
}

export const scrimClass = (isSheet?: boolean, isClosing?: boolean): string => {
  const layer = isSheet ? 'fixed inset-0 z-40' : 'absolute inset-0 z-20'
  const motion = isClosing
    ? 'animate-scrim-out pointer-events-none'
    : 'animate-scrim-in'
  // The blur is static and desktop-only: costly on phone GPUs.
  return `pointer-events-auto bg-black/35 md:backdrop-blur-[3px] ${layer} ${motion}`
}
