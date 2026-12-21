/**
 * Border detection on an already decoded raster.
 *
 * @module lib/image-hash/trim-crop
 */
import sharp from 'sharp'
import type { RawImage } from './preprocess'

/** `sharp.trim` tolerance on 0-255 channel differences. */
const TRIM_THRESHOLD = 12
/** A side must lose at least this fraction to count as a real border. */
const MIN_TRIM_FRACTION = 0.02
/** The trimmed image must keep at least this fraction of the area. */
const MIN_KEPT_AREA = 0.4

/** Longest side of the thumbnail used to find borders. */
const TRIM_PROBE_SIZE = 320

/** Sharp constructor options of a raw raster. */
export const rawOptions = (img: RawImage) => ({
  raw: { width: img.width, height: img.height, channels: img.channels },
})

export type Crop = { left: number; top: number; width: number; height: number }

/**
 * Crop rectangle (in raster pixels) that removes uniform borders, or `null`
 * when they are negligible. Borders are located on a small thumbnail so the
 * common no-border case stays cheap.
 */
export const findTrimCrop = async (img: RawImage): Promise<Crop | null> => {
  try {
    const { width, height } = img
    const thumb = await sharp(img.data, rawOptions(img))
      .resize(TRIM_PROBE_SIZE, TRIM_PROBE_SIZE, {
        fit: 'inside',
        withoutEnlargement: true,
      })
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

/** The cropped view of an already decoded raster. */
export const cropRaster = async (
  img: RawImage,
  crop: Crop
): Promise<RawImage> => {
  const { data, info } = await sharp(img.data, rawOptions(img))
    .extract(crop)
    .raw()
    .toBuffer({ resolveWithObject: true })
  return {
    data,
    width: info.width,
    height: info.height,
    channels: info.channels as 3 | 4,
  }
}
