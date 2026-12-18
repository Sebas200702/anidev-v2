/**
 * Whether animations have to be avoided.
 *
 * @module shared/utils/reduced-motion/util
 */

/**
 * The visitor chose in the preferences (`All` allows motion, `Reduced` avoids
 * it), otherwise the device decides.
 */
export const isMotionReduced = (): boolean => {
  const root = globalThis.document?.documentElement
  if (root?.dataset.motion === 'all') return false
  return (
    root?.hasAttribute('data-reduced-motion') ||
    globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')
      .matches === true
  )
}
