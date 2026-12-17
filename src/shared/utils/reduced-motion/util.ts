/**
 * Whether animations have to be avoided.
 *
 * @module shared/utils/reduced-motion/util
 */

/** The device asks for it, or the visitor did in the preferences. */
export const isMotionReduced = (): boolean =>
  globalThis.document?.documentElement?.hasAttribute('data-reduced-motion') ||
  globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')
    .matches === true
