/**
 * Linear gain ramps.
 *
 * @module domains/player/engines/audio-chain/ramp
 */

/** Takes `node` from its current gain to `value` in `seconds`. */
export const rampGain = (
  context: BaseAudioContext,
  node: GainNode,
  value: number,
  seconds: number
) => {
  const { currentTime } = context
  node.gain.cancelScheduledValues(currentTime)
  node.gain.setValueAtTime(node.gain.value, currentTime)
  node.gain.linearRampToValueAtTime(value, currentTime + seconds)
}
