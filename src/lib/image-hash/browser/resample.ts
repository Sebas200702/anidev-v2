/**
 * Separable Lanczos-3 downscale of an interleaved 8-bit raster, mirroring
 * the sharp/libvips `resize(w, h, { fit: 'fill' })` default: an integer box
 * `shrink` by floor(scale / 2), then a Lanczos-3 `reduce` by the residual.
 *
 * @module lib/image-hash/browser/resample
 */

interface Taps {
  start: Int32Array
  count: number
  weights: Float32Array
}

const A = 3

const lanczos = (x: number): number => {
  const ax = Math.abs(x)
  if (ax >= A) return 0
  if (ax < 1e-9) return 1
  const px = Math.PI * x
  return (A * Math.sin(px) * Math.sin(px / A)) / (px * px)
}

const cache = new Map<string, Taps>()

/** Per-output-pixel taps (clamped at the edges, normalized to sum 1). */
const tapsFor = (inSize: number, outSize: number, scale: number): Taps => {
  const key = `${inSize}>${outSize}@${scale}`
  const hit = cache.get(key)
  if (hit) return hit
  const support = scale > 1 ? A * scale : A
  const count = Math.ceil(support * 2) + 1
  const start = new Int32Array(outSize)
  const weights = new Float32Array(outSize * count)
  for (let o = 0; o < outSize; o++) {
    const centre = (o + 0.5) * scale - 0.5
    const first = Math.ceil(centre - support)
    start[o] = first
    let sum = 0
    for (let t = 0; t < count; t++) {
      const w = lanczos((first + t - centre) / Math.max(scale, 1))
      weights[o * count + t] = w
      sum += w
    }
    for (let t = 0; t < count; t++) weights[o * count + t] /= sum
  }
  const taps = { start, count, weights }
  cache.set(key, taps)
  return taps
}

const pass = (
  src: Uint8Array | Float32Array,
  stride: number,
  length: number,
  lines: number,
  outLength: number,
  channels: number,
  horizontal: boolean,
  scale: number
): Float32Array => {
  const { start, count, weights } = tapsFor(length, outLength, scale)
  const out = new Float32Array(
    horizontal ? lines * outLength * channels : outLength * stride
  )
  for (let line = 0; line < lines; line++) {
    for (let o = 0; o < outLength; o++) {
      for (let c = 0; c < channels; c++) {
        let acc = 0
        for (let t = 0; t < count; t++) {
          const i = Math.min(length - 1, Math.max(0, start[o] + t))
          const at = horizontal
            ? (line * length + i) * channels + c
            : i * stride + line * channels + c
          acc += src[at] * weights[o * count + t]
        }
        const v = Math.round(acc)
        const dst = horizontal
          ? (line * outLength + o) * channels + c
          : o * stride + line * channels + c
        out[dst] = Math.min(255, Math.max(0, v))
      }
    }
  }
  return out
}

/** Box-average by integer factors (libvips `shrink`), partial edge blocks kept. */
const shrink = (
  src: Uint8Array,
  width: number,
  height: number,
  channels: number,
  kx: number,
  ky: number
) => {
  const w = Math.ceil(width / kx)
  const h = Math.ceil(height / ky)
  const out = new Uint8Array(w * h * channels)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x1 = Math.min(width, (x + 1) * kx)
      const y1 = Math.min(height, (y + 1) * ky)
      for (let c = 0; c < channels; c++) {
        let sum = 0
        let n = 0
        for (let yy = y * ky; yy < y1; yy++) {
          for (let xx = x * kx; xx < x1; xx++) {
            sum += src[(yy * width + xx) * channels + c]
            n++
          }
        }
        out[(y * w + x) * channels + c] = Math.round(sum / n)
      }
    }
  }
  return { data: out, width: w, height: h }
}

/** Resizes (stretches) a `channels`-interleaved raster to `outW` x `outH`. */
export const resizeLanczos3 = (
  src: Uint8Array,
  width: number,
  height: number,
  channels: number,
  outW: number,
  outH: number
): Uint8Array => {
  const sx = width / outW
  const sy = height / outH
  const kx = Math.max(1, Math.floor(sx / 2))
  const ky = Math.max(1, Math.floor(sy / 2))
  const s = shrink(src, width, height, channels, kx, ky)
  // libvips reduces by the exact residual scale, not by the rounded size ratio.
  const rx = sx / kx
  const ry = sy / ky
  const h = pass(s.data, 0, s.width, s.height, outW, channels, true, rx)
  const v = pass(h, outW * channels, s.height, outW, outH, channels, false, ry)
  return Uint8Array.from(v)
}
