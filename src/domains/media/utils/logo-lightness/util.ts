/**
 * Measures how light a transparent logo reads on a dark surface.
 *
 * @module domains/media/utils/logo-lightness/util
 */
import { sharp } from '@media/utils/sharp'
import { READABLE_LOGO } from '@media/constants'

/**
 * Mean relative luminance of a logo's visible pixels.
 *
 * @remarks Shrinks the image, then averages the Rec. 709 luminance of the
 * pixels at least half opaque, so the transparent background never counts.
 * @param buffer - Image bytes (any format sharp reads)
 * @returns Lightness from 0 (black) to 1 (white); `null` when nothing is visible
 * @example
 * ```typescript
 * const lightness = await measureLogoLightness(buffer) // 0.82 for a white logo
 * ```
 */
export const measureLogoLightness = async (
  buffer: Buffer
): Promise<number | null> => {
  const { data, info } = await sharp(buffer)
    .resize({ width: READABLE_LOGO.sampleWidth, withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let total = 0
  let count = 0
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < 128) continue
    total += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    count += 1
  }
  return count === 0 ? null : total / count / 255
}
