import { describe, expect, it, vi } from 'vitest'
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import { createCastController } from '@player/cast/controller'
import type { CastMemory } from '@player/cast/backends/google-resume'
import type { BackendHooks, CastBackend, CastControl } from '@player/cast/types'
import type { CastTarget } from '@player/types'
import { fakeSdk } from './google-sdk'

const target = {
  url: '/api/stream/9.sun.sub/1/abc',
  format: 'hls',
  title: 'Episode 4',
  position: 0,
} as CastTarget

const hooks = (): BackendHooks => ({
  onAvailability: vi.fn(),
  onConnecting: vi.fn(),
  onConnected: vi.fn(),
  onDisconnected: vi.fn(),
})

const memory = (isCasting: boolean): CastMemory => ({
  isSet: () => isCasting,
  set: vi.fn(),
  clear: vi.fn(),
})

const backendWith = (tvTitle: string, remembered = memory(true)) => {
  const sdk = fakeSdk()
  Object.assign(sdk.mediaSession, { media: { metadata: { title: tvTitle } } })
  const loadSdk = vi.fn().mockResolvedValue(sdk.globals)
  const backend = createGoogleCastBackend({
    loadSdk,
    memory: remembered,
    origin: () => 'https://anidev.test',
    receiverAppId: 'CC1AD845',
    isSupported: () => true,
  })
  return { backend, sdk, loadSdk }
}

describe('Google Cast resume', () => {
  it('asks nothing of a page that was not casting', async () => {
    const { backend, loadSdk } = backendWith('Episode 4', memory(false))

    expect(await backend.resume?.(target, hooks())).toBe(undefined)
    expect(loadSdk).not.toHaveBeenCalled()
  })

  it('takes the session back without loading the TV again', async () => {
    const { backend, sdk } = backendWith('Episode 4')
    const on = hooks()

    expect(await backend.resume?.(target, on)).toBeDefined()
    expect(on.onConnected).toHaveBeenCalledWith('Living room')
    expect(sdk.loadMedia).not.toHaveBeenCalled()
  })

  it('leaves a TV that plays something else alone', async () => {
    const { backend } = backendWith('Episode 5')
    const on = hooks()

    expect(await backend.resume?.(target, on)).toBe(undefined)
    expect(on.onConnected).not.toHaveBeenCalled()
  })
})

describe('cast controller resume', () => {
  it('adopts the resumed session once, when there is media', async () => {
    const control = {
      subscribe: () => () => undefined,
      getSnapshot: () => ({ position: 5, hasFailed: false }),
    } as unknown as CastControl
    const resume = vi.fn().mockResolvedValue(control)
    const backend: CastBackend = {
      id: 'google',
      watch: () => () => undefined,
      start: async () => undefined,
      resume,
    }
    const controller = createCastController({
      backends: [backend],
      getKind: () => 'episode',
    })
    controller.bind('episode', () => target)

    controller.refresh()
    controller.refresh()
    await Promise.resolve()

    expect(resume).toHaveBeenCalledTimes(1)
    expect(controller.control).toBe(control)
  })
})
