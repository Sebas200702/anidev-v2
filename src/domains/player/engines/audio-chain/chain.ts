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
import type { AudioKind } from '@player/types'
import { type Nodes, KINDS, buildNodes, setNodes } from './nodes'
import { isRoutable, resumeContext } from './route'
import type { AudioChain, ContextFactory, ElementRoute } from './types'

/** Gain nodes the chain makes before anything else uses the context. */
export const CHAIN_GAIN_COUNT = KINDS.length + 4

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
