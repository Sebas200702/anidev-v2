/**
 * One element inside the chain: source, normalisation gain and volume.
 *
 * @module domains/player/engines/audio-chain/element-route
 * @remarks
 * The level is only measured while the element plays, so a discarded element
 * leaves no timer behind.
 */
import type { LevelStorage, NormalizedKind } from '@player/utils/loudness'
import { createLoudnessTap } from './loudness-tap'
import { createLoudnessTracker } from './loudness-tracker'
import { rampGain } from './ramp'
import type { ElementRoute } from './types'

/** What a route is made of. */
export interface ElementRouteDeps {
  context: AudioContext
  element: HTMLMediaElement
  kind: NormalizedKind
  /** Where the element enters the shared part of the chain. */
  output: AudioNode
  /** The "Volume normalizer" preference. */
  isNormalized: () => boolean
  storage?: LevelStorage
}

/** Wraps `element` and connects it to `output`. */
export const createElementRoute = ({
  context,
  element,
  kind,
  output,
  isNormalized,
  storage,
}: ElementRouteDeps): ElementRoute => {
  const source = context.createMediaElementSource(element)
  const readPower = createLoudnessTap(context, source)
  const normalizer = context.createGain()
  const volume = context.createGain()
  volume.gain.value = element.volume
  source.connect(normalizer)
  normalizer.connect(volume)
  volume.connect(output)
  element.volume = 1

  const tracker = createLoudnessTracker({
    kind,
    readPower,
    setGain: (value, seconds) => rampGain(context, normalizer, value, seconds),
    isEnabled: isNormalized,
    storage,
  })
  const follow = () => {
    if (element.paused) tracker.stop()
    else tracker.attach(element)
  }
  for (const type of ['playing', 'pause', 'ended', 'emptied'])
    element.addEventListener(type, follow)

  return {
    setVolume(value) {
      volume.gain.value = value
    },
    normalize(id) {
      tracker.begin(id)
      follow()
    },
  }
}
