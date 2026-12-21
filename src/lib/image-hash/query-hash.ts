/**
 * Hashes of a user-supplied query image: raw SHA-256, original pHash/dHash,
 * a border-trimmed variant, and a low-information flag.
 *
 * @module lib/image-hash/query-hash
 */
import sharp from 'sharp'
import { computeDhash } from './dhash'
import { sha256Hex } from './hash'
import { phashFromRaster } from './phash'
import { grayRaster, type ImageInput, type RawImage } from './preprocess'
import { cropRaster, findTrimCrop } from './trim-crop'
import type { QueryHashes, QueryHashVariant } from './types'

/** A pixel is "dominant" when within this gray distance of the median. */
const DOMINANT_TOLERANCE = 8
/**
 * Fraction of the 32x32 grayscale within `DOMINANT_TOLERANCE` of its median at
 * or above which an image is near-uniform (flat art, near-black banners, solid
 * logos). Calibrated on 599 real posters/banners/backgrounds/episode stills:
 * flags 2 (0.33 %), including the near-black banner that gave a wrong-anime
 * perceptual hit.
 */
export const LOW_INFORMATION_DOMINANT_FRACTION = 0.85

/** Fraction of pixels within the tolerance of the median gray value. */
const dominantFraction = (px: Uint8Array): number => {
  const median = [...px].sort((x, y) => x - y)[px.length >> 1]
  let near = 0
  for (const v of px) if (Math.abs(v - median) <= DOMINANT_TOLERANCE) near++
  return near / px.length
}

/**
 * Longest side of the single decoded raster every hash variant reuses. Well
 * above the largest hash working size (32 px) and the border probe (320 px).
 */
export const QUERY_DECODE_SIZE = 640

/** Decodes `bytes` once: EXIF-rotated, flattened to RGB, longest side capped. */
const decodeOnce = async (bytes: Uint8Array): Promise<RawImage> => {
  const { data, info } = await sharp(bytes)
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize(QUERY_DECODE_SIZE, QUERY_DECODE_SIZE, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .raw()
    .toBuffer({ resolveWithObject: true })
  return {
    data,
    width: info.width,
    height: info.height,
    channels: info.channels as 3 | 4,
  }
}

const rawOptions = (img: RawImage) => ({
  raw: { width: img.width, height: img.height, channels: img.channels },
})

/** Hashes one view of the image with the catalog pipeline. */
const hashView = async (
  label: QueryHashVariant['label'],
  input: ImageInput
): Promise<{ variant: QueryHashVariant; dominant: number }> => {
  const [raster, dhash] = await Promise.all([
    grayRaster(input, 32, 32),
    computeDhash(input),
  ])
  return {
    variant: { label, phash: phashFromRaster(raster), dhash },
    dominant: dominantFraction(raster),
  }
}

/**
 * SHA-256 of the raw bytes, pHash/dHash of the original image, a second
 * variant with uniform borders / letterbox bars removed (when they matter),
 * and whether the image is near-uniform.
 */
export const computeQueryHashes = async (
  bytes: Uint8Array
): Promise<QueryHashes> => {
  const img = await decodeOnce(bytes)
  const [original, crop] = await Promise.all([
    hashView('original', img),
    findTrimCrop(img),
  ])
  const variants = [original.variant]
  if (crop) {
    variants.push(
      (await hashView('trimmed', await cropRaster(img, crop))).variant
    )
  }
  return {
    sha256: sha256Hex(bytes),
    variants,
    lowInformation: original.dominant >= LOW_INFORMATION_DOMINANT_FRACTION,
  }
}
