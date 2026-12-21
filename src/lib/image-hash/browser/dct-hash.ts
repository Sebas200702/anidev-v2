/**
 * pHash / dHash bit packing from grayscale rasters. Same maths as
 * `@lib/image-hash/phash` and `dhash`, duplicated here because those modules
 * import sharp through `preprocess` and cannot enter a browser bundle
 * (parity is pinned by tests against `phashFromRaster`).
 *
 * @module lib/image-hash/browser/dct-hash
 */

const N = 32
const K = 8

/** COS[k][n] = cos(pi * (2n + 1) * k / 2N). */
const COS = Array.from({ length: K }, (_, k) =>
  Float64Array.from({ length: N }, (_, n) =>
    Math.cos(((2 * n + 1) * k * Math.PI) / (2 * N))
  )
)

const lowFrequencies = (px: Uint8Array): number[] => {
  const tmp = new Float64Array(N * K)
  for (let y = 0; y < N; y++) {
    for (let u = 0; u < K; u++) {
      let s = 0
      for (let x = 0; x < N; x++) s += px[y * N + x] * COS[u][x]
      tmp[y * K + u] = s
    }
  }
  const out: number[] = []
  for (let v = 0; v < K; v++) {
    for (let u = 0; u < K; u++) {
      let s = 0
      for (let y = 0; y < N; y++) s += tmp[y * K + u] * COS[v][y]
      out.push(s)
    }
  }
  return out
}

/** pHash of a 32x32 grayscale raster; the first coefficient is the MSB. */
export const phashBits = (raster: Uint8Array): bigint => {
  const coeffs = lowFrequencies(raster)
  const median = coeffs.slice(1).sort((a, b) => a - b)[31]
  let bits = 0n
  for (const c of coeffs) bits = (bits << 1n) | (c > median ? 1n : 0n)
  return bits
}

/** dHash of a 9x8 grayscale raster; the first comparison is the MSB. */
export const dhashBits = (px: Uint8Array): bigint => {
  let bits = 0n
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const i = row * 9 + col
      bits = (bits << 1n) | (px[i] > px[i + 1] ? 1n : 0n)
    }
  }
  return bits
}
