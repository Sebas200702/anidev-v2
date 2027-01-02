/**
 * Fake `<video>` and hls.js for the episode engine tests.
 *
 * @module domains/player/__tests__/helpers/video
 */
import type {
  HlsConstructorLike,
  HlsInstanceLike,
} from '@player/engines/episode/driver'
import { vi } from 'vitest'

/** `<video>` stand-in: an EventTarget with the members the engine reads. */
export class FakeVideo extends EventTarget {
  src = ''
  currentTime = 0
  duration = Number.NaN
  paused = true
  ended = false
  error: unknown = null
  playbackRate = 1
  defaultPlaybackRate = 1
  volume = 1
  muted = false
  hidden = false
  className = ''
  textTracks: unknown[] = []
  buffered = { length: 0, end: () => 0 }
  parentNode: unknown = null
  load = vi.fn()
  removeAttribute = vi.fn((name: string) => {
    if (name === 'src') this.src = ''
  })
  setAttribute = vi.fn()
  append = vi.fn()
  remove = vi.fn()
  requestPictureInPicture = vi.fn(async () => undefined)
  play = vi.fn(async () => {
    this.paused = false
    this.dispatchEvent(new Event('playing'))
  })
  pause = vi.fn(() => {
    this.paused = true
    this.dispatchEvent(new Event('pause'))
  })

  /** Fires `canplay` once the test says the media is ready. */
  ready(duration = 1440) {
    this.duration = duration
    this.dispatchEvent(new Event('loadedmetadata'))
    this.dispatchEvent(new Event('canplay'))
  }
}

/** Kills a playing source: the driver retries two fatal network errors. */
export const killByNetwork = (
  instance: { emit: (event: string, data?: unknown) => void } | undefined
) => {
  for (let error = 0; error < 3; error++)
    instance?.emit('error', { fatal: true, type: 'network' })
}

/** Scriptable hls.js: tests trigger its events. */
export const createFakeHls = (
  levels: number[] = [360, 720, 1080],
  onLoad?: (
    instance: HlsInstanceLike & {
      emit: (e: string, d?: unknown) => void
      url?: string
    }
  ) => void
) => {
  const instances: Array<
    HlsInstanceLike & {
      emit: (event: string, data?: unknown) => void
      config: unknown
      url?: string
    }
  > = []
  class FakeHls {
    static isSupported = () => true
    static Events = {
      MANIFEST_PARSED: 'manifest',
      LEVEL_SWITCHED: 'level',
      ERROR: 'error',
    }
    static ErrorTypes = { MEDIA_ERROR: 'media', NETWORK_ERROR: 'network' }
    levels = levels.map((height) => ({ height }))
    currentLevel = -1
    url?: string
    handlers = new Map<string, Array<(...args: unknown[]) => void>>()
    constructor(public config?: Record<string, unknown>) {
      instances.push(this as never)
    }
    on(event: string, handler: (...args: unknown[]) => void) {
      this.handlers.set(event, [...(this.handlers.get(event) ?? []), handler])
    }
    emit(event: string, data?: unknown) {
      for (const handler of this.handlers.get(event) ?? []) handler({}, data)
    }
    loadSource(url: string) {
      this.url = url
      this.emit(FakeHls.Events.MANIFEST_PARSED)
      onLoad?.(this as never)
    }
    attachMedia = vi.fn()
    startLoad = vi.fn()
    recoverMediaError = vi.fn()
    destroy = vi.fn()
  }
  return { Hls: FakeHls as unknown as HlsConstructorLike, instances }
}
