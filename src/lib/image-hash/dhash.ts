/**
 * 64-bit difference hash (9x8 grayscale, horizontal gradients).
 *
 * @module lib/image-hash/dhash
 */
import { grayRaster, type ImageInput } from './preprocess'

/** dHash of `bytes`; the first comparison is the most significant bit. */
export const computeDhash = async (bytes: ImageInput): Promise<bigint> => {
  const px = await grayRaster(bytes, 9, 8)
  let bits = 0n
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const i = row * 9 + col
      bits = (bits << 1n) | (px[i] > px[i + 1] ? 1n : 0n)
    }
  }
  return bits
}
