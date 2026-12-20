/**
 * Area-average (box) resample of an RGBA raster, for frames read back at the
 * video's native size and brought down to the indexer's 320x180 in JS.
 *
 * @module lib/image-hash/browser/area-resample
 */

/** Per-output-sample `[start, end, weights...]` source coverage on one axis. */
const axisWeights = (inSize: number, outSize: number) => {
  const scale = inSize / outSize
  return Array.from({ length: outSize }, (_, o) => {
    const lo = o * scale
    const hi = (o + 1) * scale
    const first = Math.floor(lo)
    const last = Math.min(inSize - 1, Math.ceil(hi) - 1)
    const weights: number[] = []
    for (let i = first; i <= last; i++) {
      weights.push((Math.min(hi, i + 1) - Math.max(lo, i)) / scale)
    }
    return { first, weights }
  })
}

/**
 * Downscales interleaved RGBA (`sw`x`sh`) to `dw`x`dh` by averaging every
 * source pixel under each destination pixel (fractional edge coverage).
 * Alpha is forced to 255.
 */
export const resampleRgbaArea = (
  src: Uint8ClampedArray | Uint8Array,
  sw: number,
  sh: number,
  dw: number,
  dh: number
): Uint8ClampedArray => {
  const xs = axisWeights(sw, dw)
  const ys = axisWeights(sh, dh)
  // Horizontal pass: dw x sh x RGB.
  const mid = new Float32Array(dw * sh * 3)
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < dw; x++) {
      const { first, weights } = xs[x]
      let r = 0
      let g = 0
      let b = 0
      for (let k = 0; k < weights.length; k++) {
        const i = (y * sw + first + k) * 4
        r += src[i] * weights[k]
        g += src[i + 1] * weights[k]
        b += src[i + 2] * weights[k]
      }
      const m = (y * dw + x) * 3
      mid[m] = r
      mid[m + 1] = g
      mid[m + 2] = b
    }
  }
  const out = new Uint8ClampedArray(dw * dh * 4)
  for (let y = 0; y < dh; y++) {
    const { first, weights } = ys[y]
    for (let x = 0; x < dw; x++) {
      let r = 0
      let g = 0
      let b = 0
      for (let k = 0; k < weights.length; k++) {
        const m = ((first + k) * dw + x) * 3
        r += mid[m] * weights[k]
        g += mid[m + 1] * weights[k]
        b += mid[m + 2] * weights[k]
      }
      const o = (y * dw + x) * 4
      out[o] = r
      out[o + 1] = g
      out[o + 2] = b
      out[o + 3] = 255
    }
  }
  return out
}
