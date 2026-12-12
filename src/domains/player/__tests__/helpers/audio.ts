import { vi } from 'vitest'

/** Minimal `<audio>` stand-in driven by `emit`. */
export class FakeAudio extends EventTarget {
  src = ''
  preload = ''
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

/** Minimal Web Audio graph recording what the engine wires. */
export class FakeContext {
  state = 'suspended'
  destination = {}
  gain = {
    value: 1,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  }
  currentTime = 0
  sources: unknown[] = []
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  close = vi.fn(async () => {})
  createMediaElementSource = vi.fn((element: unknown) => {
    this.sources.push(element)
    return { connect: vi.fn() }
  })
  createGain = vi.fn(() => ({ gain: this.gain, connect: vi.fn() }))
}
