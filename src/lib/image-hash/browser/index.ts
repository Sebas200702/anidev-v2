/**
 * Browser-safe pHash/dHash core (no sharp, no Node APIs).
 *
 * @module lib/image-hash/browser
 */
export { computeBrowserFingerprint, computeBrowserHashes } from './hash'
export { isLowInformation } from './low-information'
export type { BrowserHashes, PixelFrame } from './types'
export { resampleRgbaArea } from './area-resample'
