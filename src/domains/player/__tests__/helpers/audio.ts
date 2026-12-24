import { CHAIN_GAIN_COUNT } from '@player/engines/audio-chain/chain'
import { vi } from 'vitest'

/** Minimal `<audio>` stand-in driven by `emit`. */
export class FakeAudio extends EventTarget {
  src = ''
  preload = ''
  hidden = false
  style = { opacity: '', transitionDuration: '' }
  private classes = new Set<string>()
  classList = {
    add: (name: string) => this.classes.add(name),
    remove: (name: string) => this.classes.delete(name),
    contains: (name: string) => this.classes.has(name),
  }
  currentTime = 0
  duration = Number.NaN
  volume = 1
  playbackRate = 1
  defaultPlaybackRate = 1
  paused = true
  ended = false
  error: { code: number } | null = null
  buffered = { length: 0, end: () => 0 }
  readyState = 0
  play = vi.fn(async () => {
    this.paused = false
    this.emit('playing')
  })
  pause = vi.fn(() => {
    this.paused = true
    this.emit('pause')
  })
  /** Like a real element, loading resets the speed to the default. */
  load = vi.fn(() => {
    this.playbackRate = this.defaultPlaybackRate
  })
  removeAttribute = vi.fn((name: string) => {
    if (name === 'src') this.src = ''
  })
  remove = vi.fn()

  emit(type: string) {
    this.dispatchEvent(new Event(type))
  }
}

/** Gain parameter that records its ramps. */
const createParam = () => ({
  value: 1,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  cancelScheduledValues: vi.fn(),
})

/** Minimal Web Audio graph recording what the engine wires. */
export class FakeContext {
  state = 'suspended'
  destination = {}
  sampleRate = 48_000
  /** What every analyser reads: a constant has no loudness, a tone does. */
  signal = (_index: number) => 0
  currentTime = 0
  sources: unknown[] = []
  /** Every gain node, in creation order: master, normaliser, channels. */
  gains: {
    gain: ReturnType<typeof createParam>
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
    channelCount: number
    channelCountMode: string
  }[] = []
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  close = vi.fn(async () => {})
  createMediaElementSource = vi.fn((element: unknown) => {
    this.sources.push(element)
    return { connect: vi.fn() }
  })
  createGain = vi.fn(() => {
    const node = {
      gain: createParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      channelCount: 2,
      channelCountMode: 'max',
    }
    this.gains.push(node)
    return node
  })
  /** Biquad filters of the chain, in creation order. */
  filters: Record<string, unknown>[] = []
  /** Compressors of the chain: night, limiter. */
  compressors: Record<string, unknown>[] = []
  panners: { pan: ReturnType<typeof createParam>; connect: () => void }[] = []
  createBiquadFilter = vi.fn(() => {
    const node = {
      type: '',
      frequency: createParam(),
      Q: createParam(),
      gain: createParam(),
      connect: vi.fn(),
    }
    this.filters.push(node)
    return node
  })
  createDynamicsCompressor = vi.fn(() => {
    const node = {
      threshold: createParam(),
      knee: createParam(),
      ratio: createParam(),
      attack: createParam(),
      release: createParam(),
      connect: vi.fn(),
    }
    this.compressors.push(node)
    return node
  })
  createStereoPanner = vi.fn(() => {
    const node = { pan: createParam(), connect: vi.fn() }
    this.panners.push(node)
    return node
  })
  createAnalyser = vi.fn(() => ({
    fftSize: 0,
    connect: vi.fn(),
    getFloatTimeDomainData: (block: Float32Array) => {
      for (let index = 0; index < block.length; index += 1)
        block[index] = this.signal(index)
    },
  }))
  createChannelSplitter = vi.fn(() => ({ connect: vi.fn() }))

  /** The master gain (first node the graph creates after the chain's). */
  get gain() {
    return this.gains[CHAIN_GAIN_COUNT].gain
  }

  /** The music engine's normalisation gain. */
  get normalizer() {
    return this.gains[CHAIN_GAIN_COUNT + 1].gain
  }

  /** Channel gain of the n-th connected element (each also has a tap). */
  channel(index: number) {
    return this.gains[CHAIN_GAIN_COUNT + 2 + index * 2].gain
  }
}
