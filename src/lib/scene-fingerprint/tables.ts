/**
 * Constant tables of the MPEG-7 Color Layout descriptor.
 *
 * @module lib/scene-fingerprint/tables
 * @remarks Ported from `trace.moe-id` (soruly, MIT). See `color-layout.ts`.
 */

/** Zig-zag scan order of an 8x8 coefficient block. */
export const ZIGZAG = new Uint8Array([
  0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40,
  48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29,
  22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54,
  47, 55, 62, 63,
])

/** 8-point DCT-II basis, `COSIN[u][x]` (single-precision literals as ported). */
export const COSIN: readonly (readonly number[])[] = [
  [
    3.535534e-1, 3.535534e-1, 3.535534e-1, 3.535534e-1, 3.535534e-1,
    3.535534e-1, 3.535534e-1, 3.535534e-1,
  ],
  [
    4.903926e-1, 4.157348e-1, 2.777851e-1, 9.754516e-2, -9.754516e-2,
    -2.777851e-1, -4.157348e-1, -4.903926e-1,
  ],
  [
    4.619398e-1, 1.913417e-1, -1.913417e-1, -4.619398e-1, -4.619398e-1,
    -1.913417e-1, 1.913417e-1, 4.619398e-1,
  ],
  [
    4.157348e-1, -9.754516e-2, -4.903926e-1, -2.777851e-1, 2.777851e-1,
    4.903926e-1, 9.754516e-2, -4.157348e-1,
  ],
  [
    3.535534e-1, -3.535534e-1, -3.535534e-1, 3.535534e-1, 3.535534e-1,
    -3.535534e-1, -3.535534e-1, 3.535534e-1,
  ],
  [
    2.777851e-1, -4.903926e-1, 9.754516e-2, 4.157348e-1, -4.157348e-1,
    -9.754516e-2, 4.903926e-1, -2.777851e-1,
  ],
  [
    1.913417e-1, -4.619398e-1, 4.619398e-1, -1.913417e-1, -1.913417e-1,
    4.619398e-1, -4.619398e-1, 1.913417e-1,
  ],
  [
    9.754516e-2, -2.777851e-1, 4.157348e-1, -4.903926e-1, 4.903926e-1,
    -4.157348e-1, 2.777851e-1, -9.754516e-2,
  ],
]

/** Per-channel (Y, Cb, Cr) coefficient weights of the MPEG-7 distance. */
export const WEIGHTS: readonly Int32Array[] = (() => {
  const w = [
    new Int32Array(64).fill(1),
    new Int32Array(64).fill(1),
    new Int32Array(64).fill(1),
  ]
  w[0].set([2, 2, 2])
  w[1][0] = 2
  w[2].set([4, 2, 2])
  return w
})()

/** Number of luminance / chrominance coefficients kept per frame. */
export const NUM_Y = 21
export const NUM_C = 6
