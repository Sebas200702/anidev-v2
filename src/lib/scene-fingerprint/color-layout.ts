/**
 * MPEG-7 Color Layout descriptor of an RGB24 frame (33 integers).
 *
 * @module lib/scene-fingerprint/color-layout
 *
 * @remarks
 * Faithful TypeScript port of `ColorLayout.extract` from `trace.moe-id`
 * (https://github.com/soruly/trace.moe-id, `src/colorLayout.ts`), the
 * descriptor trace.moe indexes. Copyright (c) 2026 soruly, MIT License:
 * permission is granted, free of charge, to use, copy, modify and distribute
 * the software provided the copyright and permission notice are kept; the
 * software is provided "as is" without warranty. Single-precision
 * accumulators (`Float32Array`) and rounding offsets are kept on purpose so
 * the output equals the original bit for bit; changes here must keep the
 * reference vectors in `__tests__/color-layout.test.ts` green.
 *
 * Pipeline: 8x8 block averages -> YCbCr -> 8x8 DCT per channel -> zig-zag ->
 * quantization -> 21 Y + 6 Cb + 6 Cr coefficients.
 */
import { COSIN, NUM_C, NUM_Y, ZIGZAG } from './tables'
import { quantAc, quantCdc, quantYdc } from './quantize'

const dctBuffer = new Float32Array(64)

/** In-place 8x8 forward DCT of one channel. */
const fdct = (shapes: Int16Array): void => {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      let s = 0
      for (let k = 0; k < 8; k++) s += COSIN[j][k] * shapes[8 * i + k]
      dctBuffer[8 * i + j] = s
    }
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      let s = 0
      for (let k = 0; k < 8; k++) s += COSIN[i][k] * dctBuffer[8 * k + j]
      shapes[8 * i + j] = Math.floor(s + 0.499999)
    }
}

/** Per-block R, G, B sums over an 8x8 grid of a tightly packed RGB24 image. */
const blockSums = (data: Uint8Array, width: number, height: number) => {
  const sums = [
    new Float32Array(64),
    new Float32Array(64),
    new Float32Array(64),
  ]
  const xs = Array.from({ length: 9 }, (_, i) => Math.ceil((i * width) / 8))
  const ys = Array.from({ length: 9 }, (_, i) => Math.ceil((i * height) / 8))
  let ptr = 0
  for (let by = 0; by < 8; by++)
    for (let y = ys[by]; y < ys[by + 1]; y++)
      for (let bx = 0; bx < 8; bx++) {
        const k = (by << 3) + bx
        let r = sums[0][k]
        let g = sums[1][k]
        let b = sums[2][k]
        for (let x = xs[bx]; x < xs[bx + 1]; x++) {
          r += data[ptr]
          g += data[ptr + 1]
          b += data[ptr + 2]
          ptr += 3
        }
        sums[0][k] = r
        sums[1][k] = g
        sums[2][k] = b
      }
  return { sums, xs, ys }
}

/**
 * Color Layout of a tightly packed RGB24 frame.
 *
 * @param data - `width * height * 3` bytes, row-major R,G,B
 * @returns 33 ints: indices 0-20 Y, 21-26 Cb, 27-32 Cr
 * @throws {Error} When `data` is not exactly `width * height * 3` bytes
 */
export const colorLayout = (
  data: Uint8Array,
  width: number,
  height: number
): number[] => {
  if (data.length !== width * height * 3)
    throw new Error(`Expected RGB24 data of ${width}x${height}`)
  const { sums, xs, ys } = blockSums(data, width, height)
  const shape = [new Int16Array(64), new Int16Array(64), new Int16Array(64)]
  for (let by = 0; by < 8; by++)
    for (let bx = 0; bx < 8; bx++) {
      const k = (by << 3) + bx
      const count = (xs[bx + 1] - xs[bx]) * (ys[by + 1] - ys[by])
      if (count === 0) continue
      const inv = 1 / (count * 256)
      const r = sums[0][k] * inv
      const g = sums[1][k] * inv
      const b = sums[2][k] * inv
      const yy = 0.299 * r + 0.587 * g + 0.114 * b
      shape[0][k] = Math.floor(219 * yy + 16.5)
      shape[1][k] = Math.floor(126.336 * (b - yy) + 128.5)
      shape[2][k] = Math.floor(159.712 * (r - yy) + 128.5)
    }
  for (const s of shape) fdct(s)

  const coeff = [new Int16Array(64), new Int16Array(64), new Int16Array(64)]
  coeff[0][0] = quantYdc(shape[0][0] >> 3) >> 1
  coeff[1][0] = quantCdc(shape[1][0] >> 3)
  coeff[2][0] = quantCdc(shape[2][0] >> 3)
  for (let i = 1; i < 64; i++) {
    const z = ZIGZAG[i]
    coeff[0][i] = quantAc(shape[0][z] >> 1) >> 3
    coeff[1][i] = quantAc(shape[1][z]) >> 3
    coeff[2][i] = quantAc(shape[2][z]) >> 3
  }
  const out: number[] = new Array(NUM_Y + NUM_C * 2)
  for (let i = 0; i < NUM_Y; i++) out[i] = coeff[0][i]
  for (let i = 0; i < NUM_C; i++) {
    out[NUM_Y + i] = coeff[1][i]
    out[NUM_Y + NUM_C + i] = coeff[2][i]
  }
  return out
}
