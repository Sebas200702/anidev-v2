/**
 * Frequency response of the equalizer, computed without an `AudioContext`.
 *
 * @module domains/player/engines/audio-chain/response
 * @remarks
 * Same filters as the chain (RBJ cookbook biquads), so the curve the
 * preferences page draws matches what is heard, also on the server.
 */
import type { AudioPrefs } from '@player/types'
import { type FilterSpec, getFilterSpecs } from './filters'
import { dbToGain } from './gain'

const SAMPLE_RATE = 48000

interface BiquadTerms {
  a: number
  alpha: number
  beta: number
  cos: number
}

/** `[b0, b1, b2, a0, a1, a2]` of the RBJ cookbook biquad of `type`. */
const getCoefficients = (
  type: FilterSpec['type'],
  { a, alpha, beta, cos }: BiquadTerms
): number[] => {
  if (type === 'peaking') {
    return [
      1 + alpha * a,
      -2 * cos,
      1 - alpha * a,
      1 + alpha / a,
      -2 * cos,
      1 - alpha / a,
    ]
  }
  if (type === 'lowshelf') {
    return [
      a * (a + 1 - (a - 1) * cos + beta),
      2 * a * (a - 1 - (a + 1) * cos),
      a * (a + 1 - (a - 1) * cos - beta),
      a + 1 + (a - 1) * cos + beta,
      -2 * (a - 1 + (a + 1) * cos),
      a + 1 + (a - 1) * cos - beta,
    ]
  }
  return [
    a * (a + 1 + (a - 1) * cos + beta),
    -2 * a * (a - 1 + (a + 1) * cos),
    a * (a + 1 + (a - 1) * cos - beta),
    a + 1 - (a - 1) * cos + beta,
    2 * (a - 1 - (a + 1) * cos),
    a + 1 - (a - 1) * cos - beta,
  ]
}

/** Magnitude (linear) of one biquad at `frequency`. */
export const getFilterMagnitude = (
  { type, frequency, q, gain }: FilterSpec,
  at: number
): number => {
  const a = dbToGain(gain / 2)
  const w0 = (2 * Math.PI * frequency) / SAMPLE_RATE
  const alpha = Math.sin(w0) / (2 * q)
  const cos = Math.cos(w0)
  const beta = 2 * Math.sqrt(a) * alpha
  const coefficients = getCoefficients(type, { a, alpha, beta, cos })
  const [b0, b1, b2, a0, a1, a2] = coefficients as [
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  const w = (2 * Math.PI * at) / SAMPLE_RATE
  const cosW = Math.cos(w)
  const cos2W = Math.cos(2 * w)
  const sinW = Math.sin(w)
  const sin2W = Math.sin(2 * w)
  const numRe = b0 + b1 * cosW + b2 * cos2W
  const numIm = -(b1 * sinW + b2 * sin2W)
  const denRe = a0 + a1 * cosW + a2 * cos2W
  const denIm = -(a1 * sinW + a2 * sin2W)
  return Math.hypot(numRe, numIm) / Math.hypot(denRe, denIm)
}

/** Lowest and highest frequency the curve covers, in Hz. */
export const CURVE_RANGE = [20, 20000] as const

/** Response in dB (preamp included) at `points` frequencies spread in octaves. */
export const getResponse = (audio: AudioPrefs, points: number): number[] => {
  const filters = getFilterSpecs(audio)
  const [low, high] = CURVE_RANGE
  return Array.from({ length: points }, (_, index) => {
    const frequency = low * (high / low) ** (index / (points - 1))
    const db = filters.reduce(
      (sum, filter) =>
        sum + 20 * Math.log10(getFilterMagnitude(filter, frequency)),
      audio.preamp
    )
    return db
  })
}
