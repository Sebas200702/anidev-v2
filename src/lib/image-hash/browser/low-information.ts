/**
 * Low-information frame check (S15 rule): a frame whose 32x32 gray is almost
 * flat carries no scene to match (black, white, a title card fade).
 *
 * @module lib/image-hash/browser/low-information
 */

/** Share of pixels that must sit near the median to call a frame flat. */
export const LOW_INFO_SHARE = 0.85
/** Distance to the median that still counts as "near" (gray levels). */
export const LOW_INFO_BAND = 8

/** True when ≥ 85 % of `gray` is within ±8 of its median. */
export const isLowInformation = (gray: Uint8Array): boolean => {
  if (gray.length === 0) return true
  const sorted = Uint8Array.from(gray).sort()
  const median = sorted[sorted.length >> 1]
  let near = 0
  for (const v of gray) if (Math.abs(v - median) <= LOW_INFO_BAND) near++
  return near / gray.length >= LOW_INFO_SHARE
}
