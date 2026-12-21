/**
 * Audio path of the music engine, on the context of the shared chain.
 *
 * @module domains/player/engines/audio/graph
 * @remarks
 * Per element: source, channel gain (the 150 ms micro crossfade between
 * audio and video), analyser (loudness measuring, before any gain). All
 * channels meet in the normalisation gain, then the master gain (volume and
 * crossfade between tracks), then the music input of the shared chain, which
 * owns the context, the equalizer and the output. The context is created
 * lazily and only from `connect`, which the engine calls on `play()` (after a
 * user gesture). Once an element is routed through `createMediaElementSource`
 * its volume is left at 1: the proxy is same-origin, so no CORS issue
 * silences the output.
 */

import type { AudioChain } from '@player/engines/audio-chain/types'
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'

const ANALYSER_SIZE = 2048

/** Handle over the lazily created audio graph. */
export interface AudioGraph {
  /** Routes `element` through the graph (once) and resumes the context. */
  connect(element: HTMLMediaElement): Promise<void>
  /** `true` once the context exists. */
  readonly isConnected: boolean
  setGain(value: number): void
  /** Linear ramp of the master gain to `value` over `seconds`. */
  rampTo(value: number, seconds: number): void
  /** Sets the per-track normalisation gain, ramping softly. */
  setNormalization(value: number, seconds?: number): void
  /** Sets the gain of one element's channel. */
  setChannel(element: HTMLMediaElement, value: number): void
  /** Linear ramp of one element's channel. */
  rampChannel(element: HTMLMediaElement, value: number, seconds: number): void
  /** Current time-domain block of an element, `undefined` before `connect`. */
  readSamples(element: HTMLMediaElement): Float32Array | undefined
  close(): void
}

interface Channel {
  gain: GainNode
  analyser: AnalyserNode
}

const ramp = (
  context: AudioContext,
  node: GainNode,
  value: number,
  seconds: number
) => {
  const { currentTime } = context
  node.gain.cancelScheduledValues(currentTime)
  node.gain.setValueAtTime(node.gain.value, currentTime)
  node.gain.linearRampToValueAtTime(value, currentTime + seconds)
}

/** Creates a graph that joins the chain's context on first `connect`. */
export const createAudioGraph = (
  chain: AudioChain = sharedAudioChain
): AudioGraph => {
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let normalizer: GainNode | undefined
  let pendingGain = 1
  const channels = new Map<HTMLMediaElement, Channel>()

  const build = (): AudioContext => {
    context = chain.getContext()
    master = context.createGain()
    master.gain.value = pendingGain
    normalizer = context.createGain()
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
        const analyser = ctx.createAnalyser()
        analyser.fftSize = ANALYSER_SIZE
        const source = ctx.createMediaElementSource(element)
        source.connect(gain)
        source.connect(analyser)
        gain.connect(normalizer)
        channels.set(element, { gain, analyser })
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
      if (context && master) ramp(context, master, value, seconds)
    },
    setNormalization(value, seconds = 0.5) {
      if (context && normalizer) ramp(context, normalizer, value, seconds)
    },
    setChannel(element, value) {
      const channel = channels.get(element)
      if (channel) channel.gain.gain.value = value
    },
    rampChannel(element, value, seconds) {
      const channel = channels.get(element)
      if (context && channel) ramp(context, channel.gain, value, seconds)
    },
    readSamples(element) {
      const channel = channels.get(element)
      if (!channel) return undefined
      const block = new Float32Array(channel.analyser.fftSize)
      channel.analyser.getFloatTimeDomainData(block)
      return block
    },
    close() {
      master?.disconnect()
      context = undefined
      master = undefined
      normalizer = undefined
      channels.clear()
    },
  }
}
