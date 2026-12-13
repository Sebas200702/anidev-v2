/**
 * Whether the page may start audio (browser autoplay policy).
 *
 * @module domains/player/services/preview/activation
 * @remarks
 * A hover is not a user activation: `audio.play()` rejects with
 * `NotAllowedError` until the visitor has clicked, tapped or pressed a key on
 * the page. Hover previews therefore wait for that first gesture and show
 * nothing before it.
 */

/** The part of `navigator` that reports sticky user activation. */
export interface ActivationSource {
  userActivation?: { hasBeenActive: boolean }
}

/**
 * @param source - `navigator` (or a fake)
 * @param sawGesture - Set by a `pointerdown`/`keydown` listener; the fallback
 *   for browsers without `navigator.userActivation`
 */
export const hasUserActivation = (
  source: ActivationSource | undefined,
  sawGesture: boolean
): boolean => source?.userActivation?.hasBeenActive ?? sawGesture
