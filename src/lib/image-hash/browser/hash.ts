/**
 * Browser pHash/dHash of a canvas frame; mirrors the scene indexer
 * (`frameHashes` over a 320x180 RGB24 frame, sharp flatten -> resize ->
 * grayscale) without sharp or any Node API.
 *
 * @module lib/image-hash/browser/hash
 */
import { dhashBits, phashBits } from './dct-hash'
import { grayPlane } from './gray'
import { isLowInformation } from './low-information'
import { resizeLanczos3 } from './resample'
import type { BrowserHashes, PixelFrame } from './types'

/** Flattens onto white and drops alpha: interleaved RGB24. */
const toRgb24 = ({ data, width, height, channels = 4 }: PixelFrame) => {
  const pixels = width * height
  if (channels === 3) return Uint8Array.from(data.subarray(0, pixels * 3))
  const rgb = new Uint8Array(pixels * 3)
  for (let i = 0; i < pixels; i++) {
    const a = data[i * 4 + 3]
    for (let c = 0; c < 3; c++) {
      const v = data[i * 4 + c]
      rgb[i * 3 + c] =
        a === 255 ? v : Math.round((v * a + 255 * (255 - a)) / 255)
    }
  }
  return rgb
}

const gray = (
  rgb: Uint8Array,
  w: number,
  h: number,
  outW: number,
  outH: number
) => grayPlane(resizeLanczos3(rgb, w, h, 3, outW, outH), outW * outH)

/** Hashes plus the low-information verdict of the same 32x32 gray. */
export const computeBrowserFingerprint = (
  frame: PixelFrame
): BrowserHashes & { lowInfo: boolean } => {
  const rgb = toRgb24(frame)
  const { width, height } = frame
  const g32 = gray(rgb, width, height, 32, 32)
  return {
    phash: phashBits(g32),
    dhash: dhashBits(gray(rgb, width, height, 9, 8)),
    lowInfo: isLowInformation(g32),
  }
}

/** pHash and dHash of `frame` (same representation the index stores). */
export const computeBrowserHashes = (frame: PixelFrame): BrowserHashes => {
  const { phash, dhash } = computeBrowserFingerprint(frame)
  return { phash, dhash }
}
