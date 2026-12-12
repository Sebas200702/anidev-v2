/**
 * Fakes shared by the cast tests.
 *
 * @module domains/player/__tests__/cast/helpers
 */
import type {
  BackendHooks,
  CastBackend,
  CastBackendId,
  CastControl,
  RemoteSnapshot,
} from '@player/cast/types'
import { createCastController } from '@player/cast/controller'
import type { CastTarget } from '@player/types'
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
  const listeners = new Set<(change: 'time' | 'status' | 'ended') => void>()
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
    end: vi.fn(),
  }
  return {
    control,
    current,
    emit: (change: 'time' | 'status' | 'ended') =>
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
  title: 'Episodio 2',
  position: 10,
  ...patch,
})

/** A controller that treats the current item as an episode. */
export const makeController = (...backends: CastBackend[]) =>
  createCastController({ backends, getKind: () => 'episode' })
