/**
 * Tests for playback rate and text style on the Google Cast session (S8).
 *
 * @module domains/player/__tests__/cast/google-rate-style
 */
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import type { CastSettings } from '@player/cast/engine/settings'
import { toCastTextStyle } from '@player/cast/text-style'
import type { BackendHooks } from '@player/cast/types'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import type { CastTarget } from '@player/types'
import { describe, expect, it, vi } from 'vitest'
import { fakeSdk } from './google-sdk'

const MEDIA_NAMESPACE = 'urn:x-cast:com.google.cast.media'

const hooks = (): BackendHooks => ({
  onAvailability: vi.fn(),
  onConnecting: vi.fn(),
  onConnected: vi.fn(),
  onDisconnected: vi.fn(),
})

const settings: CastSettings = {
  getRate: () => 1.5,
  getStyle: () => ({
    ...DEFAULT_SUBTITLE_STYLE,
    size: 150,
    color: 'yellow',
    edge: 'shadow',
  }),
  watchRate: () => () => undefined,
  watchStyle: () => () => undefined,
}

const styled = toCastTextStyle(settings.getStyle())

const connect = async (patch: Partial<CastTarget> = {}) => {
  const sdk = fakeSdk()
  const control = await createGoogleCastBackend({
    loadSdk: async () => sdk.globals,
    origin: () => 'https://anidev.app',
    isSupported: () => true,
    settings,
  }).start(
    {
      url: '/api/stream/42/1700/abc',
      format: 'hls',
      title: 'Episode 2',
      position: 30,
      ...patch,
    },
    hooks()
  )
  if (!control) throw new Error('no control')
  const request = sdk.loadMedia.mock.calls[0]?.[0] as {
    playbackRate?: number
    media: { textTrackStyle?: Record<string, unknown> }
  }
  return { sdk, control, request }
}

describe('Google Cast playback rate and text style', () => {
  it('loads with the playback rate and the text track style', async () => {
    const { request } = await connect()
    expect(request.playbackRate).toBe(1.5)
    expect(request.media.textTrackStyle).toMatchObject({
      fontScale: 1.5,
      foregroundColor: '#f4d35eff',
      backgroundColor: '#00000099',
      edgeType: 'DROP_SHADOW',
      edgeColor: '#000000ff',
      fontGenericFamily: 'SANS_SERIF',
    })
  })

  it('sends the rate as a media SET_PLAYBACK_RATE message', async () => {
    const { sdk, control } = await connect()
    control.setRate(2)
    expect(sdk.sendMessage).toHaveBeenCalledWith(
      MEDIA_NAMESPACE,
      expect.objectContaining({
        type: 'SET_PLAYBACK_RATE',
        mediaSessionId: 7,
        playbackRate: 2,
      })
    )
  })

  it('does not resend the rate the receiver already plays at', async () => {
    const { sdk, control } = await connect()
    control.setRate(1.5)
    expect(sdk.sendMessage).not.toHaveBeenCalled()
  })

  it('reloads at the current position when the message fails', async () => {
    const { sdk, control } = await connect()
    sdk.player.currentTime = 99
    sdk.sendMessage.mockRejectedValueOnce('CHANNEL_ERROR')
    control.setRate(2)
    await vi.waitFor(() => expect(sdk.loadMedia).toHaveBeenCalledTimes(2))
    const reload = sdk.loadMedia.mock.calls[1]?.[0] as {
      currentTime: number
      playbackRate: number
    }
    expect(reload).toMatchObject({ currentTime: 99, playbackRate: 2 })
  })

  it('edits the style without touching the active tracks', async () => {
    const { sdk, control } = await connect()
    control.setTextStyle(styled)
    const [request] = sdk.mediaSession.editTracksInfo.mock.calls[0] ?? []
    expect(request.activeTrackIds).toBeUndefined()
    expect(request.textTrackStyle).toMatchObject({
      fontScale: 1.5,
      edgeType: 'DROP_SHADOW',
    })
  })

  it('sends nothing while the receiver holds no media', async () => {
    const { sdk, control } = await connect()
    sdk.sdkState.hasMediaSession = false
    control.setRate(2)
    control.setTextStyle(styled)
    expect(sdk.sendMessage).not.toHaveBeenCalled()
    expect(sdk.mediaSession.editTracksInfo).not.toHaveBeenCalled()
  })
})
