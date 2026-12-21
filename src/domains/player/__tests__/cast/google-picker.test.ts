/**
 * Dismissing the device picker keeps Google Cast available (S2).
 *
 * @module domains/player/__tests__/cast/google-picker
 */
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import type { BackendHooks } from '@player/cast/types'
import type { CastTarget } from '@player/types'
import { describe, expect, it, vi } from 'vitest'
import { fakeSdk } from './google-sdk'

const hooks = (): BackendHooks => ({
  onAvailability: vi.fn(),
  onConnecting: vi.fn(),
  onConnected: vi.fn(),
  onDisconnected: vi.fn(),
})
const target: CastTarget = {
  url: '/api/stream/42/1700/abc',
  format: 'hls',
  title: 'Episode 2',
  position: 30,
}
const backendOf = (sdk: ReturnType<typeof fakeSdk>, origin: string) =>
  createGoogleCastBackend({
    loadSdk: async () => sdk.globals,
    origin: () => origin,
    isSupported: () => true,
  })

describe('Google Cast picker and reachability (S2)', () => {
  it('treats any rejected requestSession as a quiet disconnect', async () => {
    const h = hooks()
    const backend = backendOf(fakeSdk('session_error'), 'https://anidev.app')
    await expect(backend.start(target, h)).resolves.toBeUndefined()
    expect(h.onDisconnected).toHaveBeenCalled()
    expect(h.onAvailability).not.toHaveBeenCalledWith('no')
  })

  it('still marks Google Cast unavailable when the SDK fails to load', async () => {
    const h = hooks()
    const backend = createGoogleCastBackend({
      loadSdk: async () => {
        throw new Error('sdk blocked')
      },
      origin: () => 'https://anidev.app',
    })
    await expect(backend.start(target, h)).rejects.toThrow('sdk blocked')
    expect(h.onAvailability).toHaveBeenCalledWith('no')
  })

  it('reports no when the receiver cannot reach the origin', () => {
    const blocked = hooks()
    backendOf(fakeSdk(), 'http://localhost:4321').watch(target, blocked)
    expect(blocked.onAvailability).toHaveBeenCalledWith('no')
    const open = hooks()
    backendOf(fakeSdk(), 'https://anidev.app').watch(target, open)
    expect(open.onAvailability).toHaveBeenCalledWith('unknown')
  })
})
