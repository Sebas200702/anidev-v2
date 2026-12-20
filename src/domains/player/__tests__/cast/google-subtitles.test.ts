/**
 * Tests for the subtitle tracks sent to the Google Cast receiver.
 *
 * @module domains/player/__tests__/cast/google-subtitles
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

const target = (patch: Partial<CastTarget> = {}): CastTarget => ({
  url: '/api/stream/42/1700/abc',
  format: 'hls',
  title: 'Episode 2',
  position: 30,
  textTracks: [
    { url: '/api/stream/1/es.vtt', language: 'es', label: 'Espanol' },
    { url: 'https://cdn.example.org/en.vtt', language: 'en', label: 'English' },
  ],
  activeTextLanguage: 'es',
  ...patch,
})

const connect = async (patch: Partial<CastTarget> = {}) => {
  const sdk = fakeSdk()
  const control = await createGoogleCastBackend({
    loadSdk: async () => sdk.globals,
    origin: () => 'https://anidev.app',
    isSupported: () => true,
  }).start(target(patch), hooks())
  if (!control) throw new Error('no control')
  const request = sdk.loadMedia.mock.calls[0]?.[0] as {
    activeTrackIds?: number[]
    media: { tracks?: Array<Record<string, unknown>> }
  }
  return { sdk, control, request }
}

describe('Google Cast subtitles', () => {
  it('sends the WebVTT tracks on the receiver origin with the active one', async () => {
    const { request } = await connect()
    expect(request.media.tracks).toEqual([
      expect.objectContaining({
        trackId: 1,
        type: 'TEXT',
        trackContentId: 'https://anidev.app/api/stream/1/es.vtt',
        trackContentType: 'text/vtt',
        subtype: 'SUBTITLES',
        name: 'Espanol',
        language: 'es',
      }),
      expect.objectContaining({
        trackId: 2,
        trackContentId: 'https://cdn.example.org/en.vtt',
        language: 'en',
      }),
    ])
    expect(request.activeTrackIds).toEqual([1])
  })

  it('activates no track when subtitles are off', async () => {
    const { request } = await connect({ activeTextLanguage: undefined })
    expect(request.media.tracks).toHaveLength(2)
    expect(request.activeTrackIds).toEqual([])
  })

  it('loads media without subtitles exactly as before', async () => {
    const { request } = await connect({
      textTracks: undefined,
      activeTextLanguage: undefined,
    })
    expect(request.media.tracks).toBeUndefined()
    expect(request.activeTrackIds).toBeUndefined()
  })

  it('edits the active tracks of the session for the chosen language', async () => {
    const { sdk, control } = await connect()
    control.setTextTrack('en')
    expect(sdk.mediaSession.editTracksInfo).toHaveBeenCalledWith(
      expect.objectContaining({ activeTrackIds: [2] }),
      expect.anything(),
      expect.anything()
    )
    expect(sdk.loadMedia).toHaveBeenCalledTimes(1)
  })

  it('clears the active tracks when subtitles are turned off', async () => {
    const { sdk, control } = await connect()
    control.setTextTrack(null)
    expect(sdk.mediaSession.editTracksInfo).toHaveBeenCalledWith(
      expect.objectContaining({ activeTrackIds: [] }),
      expect.anything(),
      expect.anything()
    )
  })
})
