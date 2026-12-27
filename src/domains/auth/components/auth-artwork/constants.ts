/**
 * @module domains/auth/components/auth-artwork/constants
 */

/** Time each background stays on screen. */
export const ROTATION_MS = 8000

/**
 * The art covers the right 64% from `lg`, the full width below. From `lg` it
 * fills the viewport height, so a 16:9 image is drawn 178vh wide.
 */
export const ARTWORK_SIZES = '(min-width: 1024px) max(64vw, 178vh), 100vw'
