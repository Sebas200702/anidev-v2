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
import { type CroppedImage, grayRaster, type ImageInput } from './preprocess'
import type { QueryHashes, QueryHashVariant } from './types'

/** `sharp.trim` tolerance on 0-255 channel differences. */
const TRIM_THRESHOLD = 12
/** A side must lose at least this fraction to count as a real border. */
const MIN_TRIM_FRACTION = 0.02
/** The trimmed image must keep at least this fraction of the area. */
const MIN_KEPT_AREA = 0.4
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

/** Longest side of the thumbnail used to find borders. */
const TRIM_PROBE_SIZE = 320

/**
 * Crop rectangle (full-resolution, after EXIF rotation) that removes uniform
 * borders, or `null` when they are negligible. Borders are located on a small
 * thumbnail so the common no-border case stays cheap.
 */
const findTrimCrop = async (
  bytes: Uint8Array
): Promise<CroppedImage['crop'] | null> => {
  try {
    const meta = await sharp(bytes).metadata()
    const swap = (meta.orientation ?? 1) >= 5
    const width = swap ? meta.height : meta.width
    const height = swap ? meta.width : meta.height
    if (!width || !height) return null
    const thumb = await sharp(bytes)
      .rotate()
      .resize(TRIM_PROBE_SIZE, TRIM_PROBE_SIZE, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#ffffff' })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const { width: thumbWidth, height: thumbHeight } = thumb.info
    // trim() runs before any resize in a sharp pipeline, hence the second step.
    const { info } = await sharp(thumb.data, {
      raw: {
        width: thumbWidth,
        height: thumbHeight,
        channels: thumb.info.channels,
      },
    })
      .trim({ threshold: TRIM_THRESHOLD })
      .raw()
      .toBuffer({ resolveWithObject: true })
    const sx = width / thumbWidth
    const sy = height / thumbHeight
    const offX = -(info.trimOffsetLeft ?? 0)
    const offY = -(info.trimOffsetTop ?? 0)
    const left = Math.round(offX * sx)
    const top = Math.round(offY * sy)
    const right = Math.round((thumbWidth - info.width - offX) * sx)
    const bottom = Math.round((thumbHeight - info.height - offY) * sy)
    const crop = {
      left,
      top,
      width: width - left - right,
      height: height - top - bottom,
    }
    const meaningful =
      Math.max(left, right) >= width * MIN_TRIM_FRACTION ||
      Math.max(top, bottom) >= height * MIN_TRIM_FRACTION
    const kept = (crop.width * crop.height) / (width * height)
    if (!meaningful || kept < MIN_KEPT_AREA) return null
    return crop.width > 0 && crop.height > 0 ? crop : null
  } catch {
    return null
  }
}

/** Hashes one view of the image with the catalog pipeline. */
const hashView = async (
  label: QueryHashVariant['label'],
  input: ImageInput
): Promise<{ variant: QueryHashVariant; dominant: number }> => {
  const raster = await grayRaster(input, 32, 32)
  return {
    variant: {
      label,
      phash: phashFromRaster(raster),
      dhash: await computeDhash(input),
    },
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
  const [original, crop] = await Promise.all([
    hashView('original', bytes),
    findTrimCrop(bytes),
  ])
  const variants = [original.variant]
  if (crop) {
    variants.push((await hashView('trimmed', { bytes, crop })).variant)
  }
  return {
    sha256: sha256Hex(bytes),
    variants,
    lowInformation: original.dominant >= LOW_INFORMATION_DOMINANT_FRACTION,
  }
}
