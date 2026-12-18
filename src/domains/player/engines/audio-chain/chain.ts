/**
 * The processing chain every sound goes through.
 *
 * @module domains/player/engines/audio-chain/chain
 * @remarks
 * Per element: source, its volume. Per kind: a gain (music, anime, trailer);
 * the anime one goes through the leveler of the volume normalizer. Then the
 * general gain, preamp, the ten bands, the dialogue boost, mono, balance,
 * night mode and a limiter so a boost never clips. Preferences move the
 * parameters of these nodes; nothing is rebuilt, since an element can only
 * be wrapped once.
 */
import { DEFAULT_PREFS } from '@player/constants'
import type { AudioKind, AudioPrefs } from '@player/types'
import { dbToGain, percentToGain } from './gain'
import { getFilterSpecs } from './filters'
import { isRoutable, resumeContext } from './route'
import type { AudioChain, ContextFactory, ElementRoute } from './types'

const KINDS: AudioKind[] = ['music', 'anime', 'trailer']

/** Gain nodes the chain makes before anything else uses the context. */
export const CHAIN_GAIN_COUNT = KINDS.length + 4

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

interface Nodes {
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

const buildNodes = (context: AudioContext): Nodes => {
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

const setNodes = (nodes: Nodes, audio: AudioPrefs) => {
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

const defaultContext: ContextFactory = () => new AudioContext()

/** Creates a chain that builds its context on first use. */
export const createAudioChain = (
  createContext: ContextFactory = defaultContext
): AudioChain => {
  let context: AudioContext | undefined
  let nodes: Nodes | undefined
  let current = DEFAULT_PREFS.audio
  let routes = new WeakMap<
    HTMLMediaElement,
    Promise<ElementRoute | undefined>
  >()

  const build = () => {
    context = createContext()
    nodes = buildNodes(context)
    setNodes(nodes, current)
    return { context, nodes }
  }
  const ready = () => (context && nodes ? { context, nodes } : build())

  const wrap = async (element: HTMLMediaElement, kind: AudioKind) => {
    try {
      if (!isRoutable(element)) return undefined
      const { context: ctx, nodes: graph } = ready()
      if (!(await resumeContext(ctx))) return undefined
      const source = ctx.createMediaElementSource(element)
      const volume = ctx.createGain()
      volume.gain.value = element.volume
      source.connect(volume)
      volume.connect(graph.kinds[kind])
      element.volume = 1
      return {
        setVolume(value: number) {
          volume.gain.value = value
        },
      }
    } catch {
      // No Web Audio, or the element already belongs to another context.
      return undefined
    }
  }

  return {
    getContext: () => ready().context,
    input: (kind) => ready().nodes.kinds[kind],
    route(element, kind) {
      const known = routes.get(element)
      if (known) return known
      const pending = wrap(element, kind).then((route) => {
        if (!route) routes.delete(element)
        return route
      })
      routes.set(element, pending)
      return pending
    },
    apply(audio) {
      current = audio
      if (nodes) setNodes(nodes, audio)
    },
    close() {
      void context?.close()
      context = undefined
      nodes = undefined
      routes = new WeakMap()
    },
  }
}
