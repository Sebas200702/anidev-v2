/**
 * Single `AudioContext` + `GainNode` path of the music engine.
 *
 * @module domains/player/engines/audio/graph
 * @remarks
 * The context is created lazily and only from `connect`, which the engine
 * calls on `play()` (after a user gesture). Once an element is routed through
 * `createMediaElementSource` its volume is the gain value: the proxy is
 * same-origin, so no CORS issue silences the output.
 */

/** Creates the context; injected in tests. */
export type ContextFactory = () => AudioContext

const defaultContext: ContextFactory = () => new AudioContext()

/** Handle over the lazily created audio graph. */
export interface AudioGraph {
  /** Routes `element` through the gain node and resumes the context. */
  connect(element: HTMLMediaElement): Promise<void>
  /** `true` once the element is routed through the gain node. */
  readonly isConnected: boolean
  setGain(value: number): void
  /** Linear ramp to `value` over `seconds`. */
  rampTo(value: number, seconds: number): void
  close(): void
}

/** Creates a graph that builds its context on first `connect`. */
export const createAudioGraph = (
  createContext: ContextFactory = defaultContext
): AudioGraph => {
  let context: AudioContext | undefined
  let gain: GainNode | undefined
  let pendingGain = 1

  return {
    get isConnected() {
      return gain !== undefined
    },
    async connect(element) {
      if (!context) {
        context = createContext()
        gain = context.createGain()
        gain.gain.value = pendingGain
        context.createMediaElementSource(element).connect(gain)
        gain.connect(context.destination)
      }
      if (context.state === 'suspended') await context.resume()
    },
    setGain(value) {
      pendingGain = value
      if (gain) gain.gain.value = value
    },
    rampTo(value, seconds) {
      pendingGain = value
      if (!context || !gain) return
      const { currentTime } = context
      gain.gain.cancelScheduledValues(currentTime)
      gain.gain.setValueAtTime(gain.gain.value, currentTime)
      gain.gain.linearRampToValueAtTime(value, currentTime + seconds)
    },
    close() {
      void context?.close()
      context = undefined
      gain = undefined
    },
  }
}
