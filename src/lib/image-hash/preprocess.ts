/**
 * Shared sharp preprocessing for the perceptual hashes.
 *
 * @module lib/image-hash/preprocess
 */
import sharp from 'sharp'

/** Decoded raw pixels (as produced by `sharp().raw()`). */
export interface RawImage {
  data: Uint8Array
  width: number
  height: number
  channels: 3 | 4
}

/** Encoded image bytes with a crop applied after EXIF rotation. */
export interface CroppedImage {
  bytes: Uint8Array
  crop: { left: number; top: number; width: number; height: number }
}

/** Encoded image bytes, a cropped view of them, or decoded raw pixels. */
export type ImageInput = Uint8Array | CroppedImage | RawImage

const open = (input: ImageInput) => {
  if (input instanceof Uint8Array) return sharp(input).rotate()
  if ('crop' in input) return sharp(input.bytes).rotate().extract(input.crop)
  return sharp(input.data, {
    raw: {
      width: input.width,
      height: input.height,
      channels: input.channels,
    },
  })
}

/** Grayscale raster of `bytes` resized (stretched) to `width` x `height`. */
export const grayRaster = async (
  bytes: ImageInput,
  width: number,
  height: number
): Promise<Uint8Array> => {
  const { data } = await open(bytes)
    .flatten({ background: '#ffffff' })
    .grayscale()
    .resize(width, height, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return data
}
