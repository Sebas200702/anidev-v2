/**
 * Web Audio node graph of the chain: construction and preference mapping.
 *
 * @module domains/player/engines/audio-chain/nodes
 */
import { DEFAULT_PREFS } from '@player/constants'
import type { AudioKind, AudioPrefs } from '@player/types'
import { getFilterSpecs } from './filters'
import { dbToGain, percentToGain } from './gain'

export const KINDS: AudioKind[] = ['music', 'anime', 'trailer']

const LEVELER = { threshold: -24, knee: 30, ratio: 3 }
const NIGHT = { threshold: -34, knee: 20, ratio: 8, makeup: 1.4 }
const OFF = { threshold: 0, knee: 0, ratio: 1 }

const setCompressor = (
  node: DynamicsCompressorNode,
  { threshold, knee, ratio }: typeof OFF
) => {
  node.threshold.value = threshold
  node.knee.value = knee
  node.ratio.value = ratio
}

export interface Nodes {
  kinds: Record<AudioKind, GainNode>
  leveler: DynamicsCompressorNode
  general: GainNode
  preamp: GainNode
  filters: BiquadFilterNode[]
  mono: GainNode
  panner: StereoPannerNode
  night: DynamicsCompressorNode
  makeup: GainNode
}

export const buildNodes = (context: AudioContext): Nodes => {
  const kinds = Object.fromEntries(
    KINDS.map((kind) => [kind, context.createGain()])
  ) as Record<AudioKind, GainNode>
  const general = context.createGain()
  const preamp = context.createGain()
  const mono = context.createGain()
  const makeup = context.createGain()
  const leveler = context.createDynamicsCompressor()
  const night = context.createDynamicsCompressor()
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -1
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.001
  limiter.release.value = 0.1
  const filters = getFilterSpecs(DEFAULT_PREFS.audio).map(({ type }) => {
    const filter = context.createBiquadFilter()
    filter.type = type
    return filter
  })
  const panner = context.createStereoPanner()
  kinds.music.connect(general)
  kinds.trailer.connect(general)
  kinds.anime.connect(leveler)
  leveler.connect(general)
  const stages = [general, preamp, ...filters, mono, panner, night, makeup]
  for (const [index, stage] of stages.entries()) {
    stage.connect(stages[index + 1] ?? limiter)
  }
  limiter.connect(context.destination)
  return {
    kinds,
    leveler,
    general,
    preamp,
    filters,
    mono,
    panner,
    night,
    makeup,
  }
}

export const setNodes = (nodes: Nodes, audio: AudioPrefs) => {
  for (const kind of KINDS) {
    nodes.kinds[kind].gain.value = percentToGain(audio.volume[kind])
  }
  nodes.general.gain.value = percentToGain(audio.volume.general)
  nodes.preamp.gain.value = dbToGain(audio.preamp)
  getFilterSpecs(audio).forEach(({ frequency, q, gain }, index) => {
    const filter = nodes.filters[index]
    if (!filter) return
    filter.frequency.value = frequency
    filter.Q.value = q
    filter.gain.value = gain
  })
  nodes.mono.channelCountMode = 'explicit'
  nodes.mono.channelCount = audio.isMono ? 1 : 2
  nodes.panner.pan.value = audio.balance / 100
  setCompressor(nodes.leveler, audio.normalize ? LEVELER : OFF)
  setCompressor(nodes.night, audio.isNightMode ? NIGHT : OFF)
  nodes.night.attack.value = 0.003
  nodes.night.release.value = 0.25
  nodes.makeup.gain.value = audio.isNightMode ? NIGHT.makeup : 1
}
