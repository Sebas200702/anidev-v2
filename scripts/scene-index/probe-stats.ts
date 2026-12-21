/**
 * Pixel statistics between a browser frame and the ffmpeg frame of the same
 * source (S28 T41): brightness, contrast, levels and gamma hints.
 *
 * @module scripts/scene-index/probe-stats
 */

/** How the browser frame differs from the reference (ffmpeg) frame. */
export interface PixelStats {
  /** Mean luma of the browser frame minus the reference, 0-255 scale. */
  meanLumaDiff: number
  /** Luma standard deviation, browser over reference (contrast). */
  stdRatio: number
  /** Least-squares fit `browser = gain * reference + offset` on luma. */
  gain: number
  offset: number
  /** `ln(mean_b) / ln(mean_ref)` on 0-1 luma: below 1 = browser brighter. */
  gamma: number
  /** Mean absolute difference over all RGB samples. */
  mae: number
}

/** BT.601 luma of a tightly packed RGB24 buffer. */
export const luma = (rgb: Uint8Array): Float64Array => {
  const out = new Float64Array(Math.floor(rgb.length / 3))
  for (let i = 0; i < out.length; i++)
    out[i] =
      0.299 * rgb[3 * i] + 0.587 * rgb[3 * i + 1] + 0.114 * rgb[3 * i + 2]
  return out
}

const mean = (v: Float64Array) => v.reduce((s, x) => s + x, 0) / (v.length || 1)

/** Compares two RGB24 frames of equal size (`browser` against `ref`). */
export const pixelStats = (
  browser: Uint8Array,
  ref: Uint8Array
): PixelStats => {
  const b = luma(browser)
  const r = luma(ref)
  const mb = mean(b)
  const mr = mean(r)
  let cov = 0
  let vb = 0
  let vr = 0
  for (let i = 0; i < b.length; i++) {
    cov += (b[i] - mb) * (r[i] - mr)
    vb += (b[i] - mb) ** 2
    vr += (r[i] - mr) ** 2
  }
  const gain = vr > 1e-9 ? cov / vr : 1
  const n = Math.min(browser.length, ref.length)
  let abs = 0
  for (let i = 0; i < n; i++) abs += Math.abs(browser[i] - ref[i])
  const nb = mb / 255
  const nr = mr / 255
  const usable = nb > 0 && nb < 1 && nr > 0 && nr < 1
  return {
    meanLumaDiff: mb - mr,
    stdRatio: vr > 1e-9 ? Math.sqrt(vb / vr) : 1,
    gain,
    offset: mb - gain * mr,
    gamma: usable ? Math.log(nb) / Math.log(nr) : 1,
    mae: abs / (n || 1),
  }
}

/** Plain-words reading of the fitted levels curve. */
export const levelsHint = (gain: number, offset: number): string => {
  if (Math.abs(gain - 1) < 0.05 && Math.abs(offset) < 4) return 'levels match'
  if (gain > 0.8 && gain < 0.92 && offset > 8 && offset < 24)
    return 'browser limited range (16-235) vs full'
  if (gain > 1.08 && gain < 1.25 && offset < -8)
    return 'browser expanded (ref limited stretched to full)'
  return `other levels (gain ${gain.toFixed(2)}, offset ${offset.toFixed(1)})`
}
