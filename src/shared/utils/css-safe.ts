/**
 * Strict validators for values interpolated into inline CSS.
 *
 * @module shared/utils/css-safe
 * @remarks
 * Showcase controls reach `style` attributes through the query string, so each
 * value must match a narrow grammar: no `;`, braces, quotes, `url(` or nested
 * functions that could smuggle extra declarations.
 */

const ASPECT_RATIO = /^(?:auto|\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?)$/
const COLOR_TOKEN = /^[a-z][a-z0-9-]*(?:\/\d{1,3})?$/i
const COLOR_HEX = /^#[0-9a-f]{3,8}$/i
const COLOR_FUNCTION = /^(?:rgb|rgba|hsl|hsla)\([0-9\s.,%/]+\)$/i
const INTERVAL = /^\d+(?:\.\d+)?(?:%|px|rem|em)?$/

/** `true` for `auto` or a `w / h` ratio of plain numbers. */
export const isSafeAspectRatio = (value: string): boolean =>
  ASPECT_RATIO.test(value.trim())

/** `true` for a token (`surface`, `surface/60`), keyword, hex or rgb/hsl call. */
export const isSafeCssColor = (value: string): boolean => {
  const trimmed = value.trim()
  return (
    COLOR_TOKEN.test(trimmed) ||
    COLOR_HEX.test(trimmed) ||
    COLOR_FUNCTION.test(trimmed)
  )
}

/** `true` for a gradient stop such as `30%`, `12px` or `0.5rem`. */
export const isSafeCssInterval = (value: string): boolean =>
  INTERVAL.test(value.trim())
