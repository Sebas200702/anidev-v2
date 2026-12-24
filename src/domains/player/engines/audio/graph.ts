/**
 * Audio path of the music engine, on the context of the shared chain.
 *
 * @module domains/player/engines/audio/graph
 * @remarks
 * Per element: source, channel gain (the 150 ms micro crossfade between
 * audio and video), loudness tap (before any gain). All
 * channels meet in the normalisation gain, then the master gain (volume and
 * crossfade between tracks), then the music input of the shared chain, which
 * owns the context, the equalizer and the output. The context is created
 * lazily and only from `connect`, which the engine calls on `play()` (after a
 * user gesture). Once an element is routed through `createMediaElementSource`
 * its volume is left at 1: the proxy is same-origin, so no CORS issue
 * silences the output.
 */

import type { AudioChain } from '@player/engines/audio-chain/types'
import {
  createLoudnessTap,
  type LoudnessTap,
} from '@player/engines/audio-chain/loudness-tap'
import { rampGain } from '@player/engines/audio-chain/ramp'
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'

/** Handle over the lazily created audio graph. */
export interface AudioGraph {
  /** Routes `element` through the graph (once) and resumes the context. */
  connect(element: HTMLMediaElement): Promise<void>
  /** `true` once the context exists. */
  readonly isConnected: boolean
  setGain(value: number): void
  /** Linear ramp of the master gain to `value` over `seconds`. */
  rampTo(value: number, seconds: number): void
  /** Ramps the per-track normalisation gain; kept until `connect`. */
  setNormalization(value: number, seconds: number): void
  /** Sets the gain of one element's channel. */
  setChannel(element: HTMLMediaElement, value: number): void
  /** Linear ramp of one element's channel. */
  rampChannel(element: HTMLMediaElement, value: number, seconds: number): void
  /** K-weighted power of an element now, `undefined` before `connect`. */
  readPower(element: HTMLMediaElement): number | undefined
  close(): void
}

interface Channel {
  gain: GainNode
  readPower: LoudnessTap
}

/** Creates a graph that joins the chain's context on first `connect`. */
export const createAudioGraph = (
  chain: AudioChain = sharedAudioChain
): AudioGraph => {
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let normalizer: GainNode | undefined
  let pendingGain = 1
  let pendingNormalization = 1
  const channels = new Map<HTMLMediaElement, Channel>()

  const build = (): AudioContext => {
    context = chain.getContext()
    master = context.createGain()
    master.gain.value = pendingGain
    normalizer = context.createGain()
    normalizer.gain.value = pendingNormalization
    normalizer.connect(master)
    master.connect(chain.input('music'))
    return context
  }

  return {
    get isConnected() {
      return context !== undefined
    },
    async connect(element) {
      const ctx = context ?? build()
      if (!channels.has(element) && normalizer) {
        const gain = ctx.createGain()
        const source = ctx.createMediaElementSource(element)
        source.connect(gain)
        gain.connect(normalizer)
        channels.set(element, {
          gain,
          readPower: createLoudnessTap(ctx, source),
        })
        element.volume = 1
      }
      if (ctx.state === 'suspended') await ctx.resume()
    },
    setGain(value) {
      pendingGain = value
      if (master) master.gain.value = value
    },
    rampTo(value, seconds) {
      pendingGain = value
      if (context && master) rampGain(context, master, value, seconds)
    },
    setNormalization(value, seconds) {
      pendingNormalization = value
      if (context && normalizer) rampGain(context, normalizer, value, seconds)
    },
    setChannel(element, value) {
      const channel = channels.get(element)
      if (channel) channel.gain.gain.value = value
    },
    rampChannel(element, value, seconds) {
      const channel = channels.get(element)
      if (context && channel) rampGain(context, channel.gain, value, seconds)
    },
    readPower: (element) => channels.get(element)?.readPower(),
    close() {
      master?.disconnect()
      context = undefined
      master = undefined
      normalizer = undefined
      channels.clear()
    },
  }
}
