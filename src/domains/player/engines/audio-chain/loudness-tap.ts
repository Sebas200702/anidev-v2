/**
 * Reads the level of a source without touching its sound.
 *
 * @module domains/player/engines/audio-chain/loudness-tap
 * @remarks
 * The source is mixed to stereo as the speakers do (a mono file sounds on
 * both sides), then each side is read on its own: one analyser would average
 * them and hear wide stereo as quieter than it is.
 */
import { getBlockPower } from '@player/utils/loudness'

/** Largest power of two needed for 400 ms and the filters' warm-up. */
const TAP_SIZE = 32_768
const SIDES = [0, 1]

/** Current K-weighted power of a source. */
export type LoudnessTap = () => number

/** Connects a tap to `source`; nothing goes on to the speakers. */
export const createLoudnessTap = (
  context: AudioContext,
  source: AudioNode
): LoudnessTap => {
  const stereo = context.createGain()
  stereo.channelCountMode = 'explicit'
  stereo.channelCount = SIDES.length
  const splitter = context.createChannelSplitter(SIDES.length)
  source.connect(stereo)
  stereo.connect(splitter)
  const sides = SIDES.map((side) => {
    const analyser = context.createAnalyser()
    analyser.fftSize = TAP_SIZE
    splitter.connect(analyser, side)
    return { analyser, samples: new Float32Array(TAP_SIZE) }
  })
  return () => {
    for (const { analyser, samples } of sides)
      analyser.getFloatTimeDomainData(samples)
    return getBlockPower(
      sides.map(({ samples }) => samples),
      context.sampleRate
    )
  }
}
