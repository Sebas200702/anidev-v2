import type {
  EngineEvent,
  EngineSnapshot,
  MediaEngine,
  MediaItem,
} from '@player/types'
import { vi } from 'vitest'

interface LoadOptions {
  startAt?: number
  signal: AbortSignal
}

/** Scriptable engine: tests drive its events and inspect its calls. */
export class FakeEngine {
  kind = 'music' as const
  capabilities = {} as MediaEngine['capabilities']
  loaded: MediaItem[] = []
  signals: AbortSignal[] = []
  startAts: Array<number | undefined> = []
  snapshot: EngineSnapshot = {
    position: 0,
    duration: 100,
    buffered: 0,
    status: 'paused',
  }
  listeners = new Set<(event: EngineEvent) => void>()
  failNextLoad = false
  load = vi.fn(async (item: MediaItem, options: LoadOptions) => {
    this.loaded.push(item)
    this.signals.push(options.signal)
    this.startAts.push(options.startAt)
    if (this.failNextLoad) throw new Error('boom')
  })
  play = vi.fn(async () => {
    this.snapshot = { ...this.snapshot, status: 'playing' }
  })
  pause = vi.fn(() => {
    this.snapshot = { ...this.snapshot, status: 'paused' }
  })
  seek = vi.fn((seconds: number) => {
    this.snapshot = { ...this.snapshot, position: seconds }
  })
  setVolume = vi.fn()
  setRate = vi.fn()
  setCaptions = vi.fn()
  preload = vi.fn(async () => {})
  fadeTo = vi.fn()
  attach = vi.fn()
  destroy = vi.fn()
  getSnapshot = () => this.snapshot
  subscribe = (listener: (event: EngineEvent) => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  emit(event: EngineEvent) {
    for (const listener of this.listeners) listener(event)
  }
}
