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
  load = vi.fn()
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
  currentTime = 0
  sources: unknown[] = []
  /** Every gain node, in creation order: master, normaliser, channels. */
  gains: { gain: ReturnType<typeof createParam>; connect: () => void }[] = []
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  close = vi.fn(async () => {})
  createMediaElementSource = vi.fn((element: unknown) => {
    this.sources.push(element)
    return { connect: vi.fn() }
  })
  createGain = vi.fn(() => {
    const node = { gain: createParam(), connect: vi.fn() }
    this.gains.push(node)
    return node
  })
  createAnalyser = vi.fn(() => ({
    fftSize: 0,
    connect: vi.fn(),
    getFloatTimeDomainData: vi.fn((block: Float32Array) => block.fill(0.1)),
  }))

  /** The master gain (first node the graph creates). */
  get gain() {
    return this.gains[0].gain
  }

  /** Channel gain of the n-th connected element. */
  channel(index: number) {
    return this.gains[2 + index].gain
  }
}
