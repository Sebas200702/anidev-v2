/**
 * Tests for overlapping loads on the Google Cast session (S8).
 *
 * @module domains/player/__tests__/cast/google-overlap
 */
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import type { CastSettings } from '@player/cast/engine/settings'
import type { ReceiverMedia } from '@player/cast/types'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { describe, expect, it, vi } from 'vitest'
import { fakeSdk } from './google-sdk'

const settings: CastSettings = {
  getRate: () => 1,
  getStyle: () => DEFAULT_SUBTITLE_STYLE,
  watchRate: () => () => undefined,
  watchStyle: () => () => undefined,
}

const media = (contentUrl: string): ReceiverMedia => ({
  contentUrl,
  contentType: 'application/x-mpegURL',
  title: 'Episode',
  startAt: 0,
})

const connect = async () => {
  const sdk = fakeSdk()
  const control = await createGoogleCastBackend({
    loadSdk: async () => sdk.globals,
    origin: () => 'https://anidev.app',
    isSupported: () => true,
    settings,
  }).start(
    { url: '/api/stream/42/1700/abc', format: 'hls', title: 'E', position: 0 },
    {
      onAvailability: vi.fn(),
      onConnecting: vi.fn(),
      onConnected: vi.fn(),
      onDisconnected: vi.fn(),
    }
  )
  if (!control) throw new Error('no control')
  const finish: Array<() => void> = []
  sdk.loadMedia.mockClear()
  sdk.loadMedia.mockImplementation(
    () =>
      new Promise<undefined>((resolve) => {
        finish.push(() => resolve(undefined))
      })
  )
  return { sdk, control, finish }
}

describe('Google Cast overlapping loads', () => {
  it('keeps a rate change pending until the latest load settles', async () => {
    const { sdk, control, finish } = await connect()
    const first = control.load(media('/a'))
    const second = control.load(media('/b'))
    finish[0]?.()
    await first
    control.setRate(2)
    expect(sdk.sendMessage).not.toHaveBeenCalled()
    finish[1]?.()
    await second
    expect(sdk.sendMessage).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ type: 'SET_PLAYBACK_RATE', playbackRate: 2 })
    )
  })

  it('carries a rate chosen during the previous load', async () => {
    const { sdk, control } = await connect()
    void control.load(media('/a'))
    control.setRate(2)
    void control.load(media('/b'))
    const request = sdk.loadMedia.mock.calls[1]?.[0] as {
      playbackRate?: number
    }
    expect(request.playbackRate).toBe(2)
  })
})
