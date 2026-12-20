/**
 * Browser-safe pHash/dHash core (no sharp, no Node APIs).
 *
 * @module lib/image-hash/browser
 */
export { computeBrowserHashes } from './hash'
export type { BrowserHashes, PixelFrame } from './types'
export { resampleRgbaArea } from './area-resample'
