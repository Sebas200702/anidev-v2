/**
 * 64-bit perceptual hash from the low-frequency 2-D DCT of a 32x32 raster.
 *
 * @module lib/image-hash/phash
 */
import { grayRaster, type ImageInput } from './preprocess'

const N = 32
const K = 8

/** COS[k][n] = cos(pi * (2n + 1) * k / 2N). */
const COS = Array.from({ length: K }, (_, k) =>
  Array.from({ length: N }, (_, n) =>
    Math.cos(((2 * n + 1) * k * Math.PI) / (2 * N))
  )
)

/** Top-left KxK DCT-II coefficients (unnormalized) of an NxN raster. */
const lowFrequencies = (px: Uint8Array): number[] => {
  // Rows first: tmp[y][u] = sum_x px[y][x] * COS[u][x]
  const tmp = Array.from({ length: N }, (_, y) =>
    Array.from({ length: K }, (_, u) => {
      let s = 0
      for (let x = 0; x < N; x++) s += px[y * N + x] * COS[u][x]
      return s
    })
  )
  const out: number[] = []
  for (let v = 0; v < K; v++) {
    for (let u = 0; u < K; u++) {
      let s = 0
      for (let y = 0; y < N; y++) s += tmp[y][u] * COS[v][y]
      out.push(s)
    }
  }
  return out
}

/** pHash of a 32x32 grayscale raster; the first coefficient is the MSB. */
export const phashFromRaster = (raster: Uint8Array): bigint => {
  const coeffs = lowFrequencies(raster)
  const sorted = coeffs.slice(1).sort((a, b) => a - b)
  const median = sorted[31] // 63 values: the exact middle
  let bits = 0n
  for (const c of coeffs) bits = (bits << 1n) | (c > median ? 1n : 0n)
  return bits
}

/** pHash of `bytes`. */
export const computePhash = async (bytes: ImageInput): Promise<bigint> =>
  phashFromRaster(await grayRaster(bytes, N, N))
