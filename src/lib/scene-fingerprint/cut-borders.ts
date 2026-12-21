/**
 * Black-bar removal of a query frame, as trace.moe's `cutBorders` does.
 *
 * @module lib/scene-fingerprint/cut-borders
 *
 * @remarks
 * A pixel is dark when its luma is <= {@link DARK_LUMA}; a row or column is a
 * bar when more than {@link BAR_FRACTION} of it is dark. Bars are cut from
 * the outside in (rows first, then columns of the kept rows). When something
 * was cut and the remaining box is not within {@link RATIO_TOLERANCE} of
 * 4:3, 16:9 or 21:9, it is trimmed (centered) to the nearest of them. A frame
 * without bars is never cropped.
 */

export interface CropBox {
  left: number
  top: number
  width: number
  height: number
}

export const DARK_LUMA = 10
export const BAR_FRACTION = 0.95
export const RATIO_TOLERANCE = 0.05
export const STANDARD_RATIOS = [4 / 3, 16 / 9, 21 / 9]

const lumaAt = (d: Uint8Array, i: number): number =>
  0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]

/** Standard ratio closest to `ratio`; `ratio` itself when `ratios` is empty. */
export const nearestRatio = (
  ratio: number,
  ratios: number[] = STANDARD_RATIOS
): number =>
  ratios.reduce(
    (best, r) => (Math.abs(ratio - r) < Math.abs(ratio - best) ? r : best),
    ratios[0] ?? ratio
  )

/** Snaps a cut box to the nearest standard ratio by trimming its longer side. */
const snap = (box: CropBox): CropBox => {
  const ratio = box.width / box.height
  if (STANDARD_RATIOS.some((r) => Math.abs(ratio - r) <= RATIO_TOLERANCE))
    return box
  const target = nearestRatio(ratio)
  if (ratio > target) {
    const width = Math.round(box.height * target)
    return { ...box, left: box.left + ((box.width - width) >> 1), width }
  }
  const height = Math.round(box.width / target)
  return { ...box, top: box.top + ((box.height - height) >> 1), height }
}

/** Crop box of `data` (tightly packed RGB24) without its black bars. */
export const cutBorders = (
  data: Uint8Array,
  width: number,
  height: number
): CropBox => {
  const whole = { left: 0, top: 0, width, height }
  const darkRow = (y: number): boolean => {
    let dark = 0
    for (let x = 0; x < width; x++)
      if (lumaAt(data, (y * width + x) * 3) <= DARK_LUMA) dark++
    return dark > width * BAR_FRACTION
  }
  let top = 0
  while (top < height && darkRow(top)) top++
  if (top === height) return whole
  let bottom = height - 1
  while (bottom > top && darkRow(bottom)) bottom--
  const rows = bottom - top + 1
  const darkCol = (x: number): boolean => {
    let dark = 0
    for (let y = top; y <= bottom; y++)
      if (lumaAt(data, (y * width + x) * 3) <= DARK_LUMA) dark++
    return dark > rows * BAR_FRACTION
  }
  let left = 0
  while (left < width && darkCol(left)) left++
  let right = width - 1
  while (right > left && darkCol(right)) right--
  const box = { left, top, width: right - left + 1, height: rows }
  if (box.width === width && box.height === height) return whole
  return snap(box)
}
