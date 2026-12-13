/**
 * Tests for the browser-driven backends: Remote Playback and AirPlay.
 *
 * @module domains/player/__tests__/cast/browser-backends
 */
import { createAirPlayBackend } from '@player/cast/backends/airplay'
import { createRemotePlaybackBackend } from '@player/cast/backends/remote-playback'
import type { BackendHooks } from '@player/cast/types'
import type { CastTarget } from '@player/types'
import { describe, expect, it, vi } from 'vitest'

const hooks = (): BackendHooks => ({
  onAvailability: vi.fn(),
  onConnecting: vi.fn(),
  onConnected: vi.fn(),
  onDisconnected: vi.fn(),
})

const fakeRemote = (prompt = vi.fn().mockResolvedValue(undefined)) => {
  const remote = Object.assign(new EventTarget(), {
    state: 'disconnected',
    prompt,
    callback: undefined as ((available: boolean) => void) | undefined,
    watchAvailability: vi.fn(async (cb: (available: boolean) => void) => {
      remote.callback = cb
      return 7
    }),
    cancelWatchAvailability: vi.fn().mockResolvedValue(undefined),
  })
  return remote
}

const targetOf = (element: unknown): CastTarget => ({
  element: element as HTMLMediaElement,
  url: '/api/stream/1/2/3',
  format: 'hls',
  title: 'Episodio 1',
  position: 0,
})

describe('Remote Playback backend', () => {
  it('reports no target when the element has no remote', () => {
    const h = hooks()
    createRemotePlaybackBackend().watch(targetOf({}), h)
    expect(h.onAvailability).toHaveBeenCalledWith('no')
  })

  it('follows availability and the connection state of the element', async () => {
    const remote = fakeRemote()
    const h = hooks()
    const stop = createRemotePlaybackBackend().watch(targetOf({ remote }), h)
    await Promise.resolve()
    remote.callback?.(true)
    expect(h.onAvailability).toHaveBeenLastCalledWith('yes')
    remote.state = 'connecting'
    remote.dispatchEvent(new Event('connecting'))
    remote.state = 'connected'
    remote.dispatchEvent(new Event('connect'))
    remote.state = 'disconnected'
    remote.dispatchEvent(new Event('disconnect'))
    expect(h.onConnecting).toHaveBeenCalledOnce()
    expect(h.onConnected).toHaveBeenCalledWith(undefined)
    expect(h.onDisconnected).toHaveBeenCalledOnce()
    stop()
    expect(remote.cancelWatchAvailability).toHaveBeenCalled()
  })

  it('prompts, lets the browser drive and swallows a dismissed picker', async () => {
    const dismissed = Object.assign(new Error('x'), { name: 'NotAllowedError' })
    const remote = fakeRemote(vi.fn().mockRejectedValue(dismissed))
    const control = await createRemotePlaybackBackend().start(
      targetOf({ remote }),
      hooks()
    )
    expect(remote.prompt).toHaveBeenCalled()
    expect(control).toBeUndefined()
  })

  it('throws when the browser cannot play this media remotely', async () => {
    const unsupported = Object.assign(new Error('x'), {
      name: 'NotSupportedError',
    })
    const remote = fakeRemote(vi.fn().mockRejectedValue(unsupported))
    await expect(
      createRemotePlaybackBackend().start(targetOf({ remote }), hooks())
    ).rejects.toThrow()
  })
})

describe('AirPlay backend', () => {
  const fakeVideo = () =>
    Object.assign(new EventTarget(), {
      webkitShowPlaybackTargetPicker: vi.fn(),
      webkitCurrentPlaybackTargetIsWireless: false,
    })

  it('reports no target outside Safari', () => {
    const h = hooks()
    createAirPlayBackend().watch(targetOf({}), h)
    expect(h.onAvailability).toHaveBeenCalledWith('no')
  })

  it('follows the target availability and the wireless state', () => {
    const video = fakeVideo()
    const h = hooks()
    createAirPlayBackend().watch(targetOf(video), h)
    video.dispatchEvent(
      Object.assign(new Event('webkitplaybacktargetavailabilitychanged'), {
        availability: 'available',
      })
    )
    expect(h.onAvailability).toHaveBeenLastCalledWith('yes')
    video.webkitCurrentPlaybackTargetIsWireless = true
    video.dispatchEvent(
      new Event('webkitcurrentplaybacktargetiswirelesschanged')
    )
    expect(h.onConnected).toHaveBeenCalled()
    video.webkitCurrentPlaybackTargetIsWireless = false
    video.dispatchEvent(
      new Event('webkitcurrentplaybacktargetiswirelesschanged')
    )
    expect(h.onDisconnected).toHaveBeenCalled()
  })

  it('opens the picker and leaves the session to the browser', async () => {
    const video = fakeVideo()
    const control = await createAirPlayBackend().start(targetOf(video), hooks())
    expect(video.webkitShowPlaybackTargetPicker).toHaveBeenCalled()
    expect(control).toBeUndefined()
  })
})
