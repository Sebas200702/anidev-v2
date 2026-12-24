/**
 * K-weighted power of an audio block (ITU-R BS.1770).
 *
 * @module domains/player/utils/loudness/k-weighting
 * @remarks
 * Two filters imitate the ear: a shelf that raises the treble and a high-pass
 * that drops the deep bass. Their coefficients depend on the sample rate.
 */
import { BLOCK_SECONDS, WARMUP_SAMPLES } from './constants'

interface Biquad {
  b0: number
  b1: number
  b2: number
  a1: number
  a2: number
}

const getShelf = (sampleRate: number): Biquad => {
  const q = 0.7071752369554196
  const k = Math.tan((Math.PI * 1681.974450955533) / sampleRate)
  const high = 10 ** (3.999843853973347 / 20)
  const band = high ** 0.4996667741545416
  const a0 = 1 + k / q + k * k
  return {
    b0: (high + (band * k) / q + k * k) / a0,
    b1: (2 * (k * k - high)) / a0,
    b2: (high - (band * k) / q + k * k) / a0,
    a1: (2 * (k * k - 1)) / a0,
    a2: (1 - k / q + k * k) / a0,
  }
}

const getHighPass = (sampleRate: number): Biquad => {
  const q = 0.5003270373238773
  const k = Math.tan((Math.PI * 38.13547087602444) / sampleRate)
  const a0 = 1 + k / q + k * k
  return {
    b0: 1,
    b1: -2,
    b2: 1,
    a1: (2 * (k * k - 1)) / a0,
    a2: (1 - k / q + k * k) / a0,
  }
}

const createFilter = ({ b0, b1, b2, a1, a2 }: Biquad) => {
  let [z1, z2] = [0, 0]
  return (input: number): number => {
    const output = b0 * input + z1
    z1 = b1 * input - a1 * output + z2
    z2 = b2 * input - a2 * output
    return output
  }
}

/** Power of the last 400 ms of `samples`; what comes before is warm-up. */
const getChannelPower = (samples: Float32Array, sampleRate: number): number => {
  const length = Math.min(
    Math.round(sampleRate * BLOCK_SECONDS),
    Math.max(samples.length - WARMUP_SAMPLES, 0)
  )
  if (length === 0) return 0
  const start = samples.length - length
  const shelf = createFilter(getShelf(sampleRate))
  const highPass = createFilter(getHighPass(sampleRate))
  let sum = 0
  for (let index = start - WARMUP_SAMPLES; index < samples.length; index += 1) {
    const value = highPass(shelf(samples[index] ?? 0))
    if (index >= start) sum += value * value
  }
  return sum / length
}

/** K-weighted power of a block: the sum of its channels. */
export const getBlockPower = (
  channels: readonly Float32Array[],
  sampleRate: number
): number =>
  channels.reduce(
    (total, samples) => total + getChannelPower(samples, sampleRate),
    0
  )
