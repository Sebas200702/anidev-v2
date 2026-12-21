/**
 * Types of the browser hash core.
 *
 * @module lib/image-hash/browser/types
 */

/** `ImageData`-like RGBA raster (also accepts a tightly packed RGB24 one). */
export interface PixelFrame {
  data: Uint8ClampedArray | Uint8Array
  width: number
  height: number
  /** Bytes per pixel: 4 for canvas `ImageData` (default), 3 for RGB24. */
  channels?: 3 | 4
}

/** 64-bit pHash and dHash (unsigned), as the scene indexer computes them. */
export interface BrowserHashes {
  phash: bigint
  dhash: bigint
}
