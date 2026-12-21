/**
 * Fakes shared by the cast tests.
 *
 * @module domains/player/__tests__/cast/helpers
 */
import type {
  BackendHooks,
  CastBackend,
  CastBackendId,
  CastChange,
  CastControl,
  RemoteSnapshot,
} from '@player/cast/types'
import { createCastController } from '@player/cast/controller'
import type {
  CastTarget,
  EngineEvent,
  EngineSnapshot,
  MediaEngine,
} from '@player/types'
import { vi } from 'vitest'

/** A backend whose hooks and `start` result the test controls. */
export const fakeBackend = (
  id: CastBackendId,
  start: CastBackend['start'] = async () => undefined
) => {
  const state = { hooks: undefined as BackendHooks | undefined }
  const backend: CastBackend = {
    id,
    watch: vi.fn((_target, hooks) => {
      state.hooks = hooks
      return vi.fn()
    }),
    start: vi.fn(start),
  }
  return { backend, state }
}

/** A page-driven control with a mutable snapshot. */
export const fakeControl = (snapshot: Partial<RemoteSnapshot> = {}) => {
  const listeners = new Set<(change: CastChange) => void>()
  const current: RemoteSnapshot = {
    position: 0,
    duration: 1400,
    isPlaying: true,
    hasEnded: false,
    ...snapshot,
  }
  const control: CastControl = {
    play: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    getSnapshot: () => current,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    load: vi.fn().mockResolvedValue(undefined),
    setTextTrack: vi.fn(),
    setRate: vi.fn(),
    setTextStyle: vi.fn(),
    end: vi.fn(),
  }
  return {
    control,
    current,
    emit: (change: CastChange) =>
      listeners.forEach((listener) => {
        listener(change)
      }),
  }
}

/** A castable target on an element object. */
export const targetOf = (patch: Partial<CastTarget> = {}): CastTarget => ({
  element: {} as HTMLMediaElement,
  url: '/api/stream/42/1700/abc',
  format: 'hls',
  title: 'Episode 2',
  position: 10,
  ...patch,
})

/** A controller that treats the current item as an episode. */
export const makeController = (...backends: CastBackend[]) =>
  createCastController({ backends, getKind: () => 'episode' })

/** A video engine whose cast target and events the test controls. */
export const fakeEngine = () => {
  const listeners = new Set<(event: EngineEvent) => void>()
  const snapshot: EngineSnapshot = {
    position: 5,
    duration: 1400,
    buffered: 60,
    status: 'paused',
  }
  const engine = {
    kind: 'episode',
    capabilities: {
      seek: true,
      rate: true,
      quality: true,
      captions: true,
      audioTracks: true,
      pip: true,
      cast: false,
      crossfade: false,
      temporal: true,
    },
    load: vi.fn().mockResolvedValue(undefined),
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    setRate: vi.fn(),
    getSnapshot: () => snapshot,
    subscribe: (listener: (event: EngineEvent) => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    castTarget: vi.fn(() => targetOf({ position: 42 })),
    attach: vi.fn(),
    destroy: vi.fn(),
  } as unknown as MediaEngine
  return {
    engine,
    emit: (event: EngineEvent) =>
      listeners.forEach((l) => {
        l(event)
      }),
  }
}

/** A music-like engine exposing the warm-gate contract. */
export type Warm = MediaEngine & { hold(): void; publish(): void }

/** A fake engine that follows the warm-gate contract (`hold`/`publish`). */
export const warmEngine = (url: string) => {
  const fake = fakeEngine()
  const engine = fake.engine as Warm
  engine.hold = vi.fn()
  engine.publish = vi.fn()
  ;(engine.castTarget as ReturnType<typeof vi.fn>).mockImplementation(() =>
    targetOf({ url, position: 0 })
  )
  return engine
}
