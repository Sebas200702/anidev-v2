/**
 * Non-linear quantizers of the MPEG-7 Color Layout coefficients.
 *
 * @module lib/scene-fingerprint/quantize
 * @remarks Ported from `trace.moe-id` (soruly, MIT). See `color-layout.ts`.
 */

/** Luminance DC quantizer. */
export const quantYdc = (i: number): number => {
  if (i > 192) return 112 + ((i - 192) >> 2)
  if (i > 160) return 96 + ((i - 160) >> 1)
  if (i > 96) return 32 + (i - 96)
  if (i > 64) return 16 + ((i - 64) >> 1)
  return i >> 2
}

/** Chrominance DC quantizer. */
export const quantCdc = (i: number): number => {
  if (i > 191) return 63
  if (i > 160) return 56 + ((i - 160) >> 2)
  if (i > 144) return 48 + ((i - 144) >> 1)
  if (i > 112) return 16 + (i - 112)
  if (i > 96) return 8 + ((i - 96) >> 1)
  if (i > 64) return (i - 64) >> 2
  return 0
}

/** AC quantizer shared by the three channels. */
export const quantAc = (i: number): number => {
  const val = Math.max(-256, Math.min(255, i))
  const abs = Math.abs(val)
  let j: number
  if (abs > 127) j = 64 + (abs >> 2)
  else if (abs > 63) j = 32 + (abs >> 1)
  else j = abs
  return (val < 0 ? -j : j) + 128
}
