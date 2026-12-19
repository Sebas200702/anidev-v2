/**
 * Tests for the Google Cast backend and its session control.
 *
 * @module domains/player/__tests__/cast/google-cast
 */
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import type { CastGlobals } from '@player/cast/backends/sdk-types'
import type { BackendHooks } from '@player/cast/types'
import type { CastTarget } from '@player/types'
import { describe, expect, it, vi } from 'vitest'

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
  subtitle: 'Frieren',
  artworkUrl: '/media/p.jpg',
  position: 30,
}

/** A constructor that always yields `instance`. */
const constructing = (instance: object) =>
  vi.fn(function constructInstance() {
    return instance
  })

const fakeSdk = (requestResult: string | undefined = undefined) => {
  const loadMedia = vi.fn().mockResolvedValue(undefined)
  const endSession = vi.fn()
  const mediaSession = { idleReason: null as string | null }
  const session = {
    getCastDevice: () => ({ friendlyName: 'Living room' }),
    getMediaSession: () => mediaSession,
    loadMedia,
    endSession,
  }
  const stateListeners: Array<(e: { castState?: string }) => void> = []
  const player = {
    currentTime: 0,
    duration: 1400,
    isPaused: false,
    playerState: 'PLAYING' as string | null,
    volumeLevel: 1,
  }
  const changeListeners: Array<() => void> = []
  const controller = {
    addEventListener: (_t: string, l: () => void) => changeListeners.push(l),
    removeEventListener: vi.fn(),
    playOrPause: vi.fn(),
    seek: vi.fn(),
    setVolumeLevel: vi.fn(),
  }
  const context = {
    setOptions: vi.fn(),
    getCurrentSession: () => session,
    requestSession: vi.fn().mockResolvedValue(requestResult),
    addEventListener: (_t: string, l: (e: { castState?: string }) => void) =>
      stateListeners.push(l),
    removeEventListener: vi.fn(),
  }
  class Plain {}
  const globals = {
    cast: {
      framework: {
        CastContext: { getInstance: () => context },
        RemotePlayer: constructing(player),
        RemotePlayerController: constructing(controller),
        CastContextEventType: { CAST_STATE_CHANGED: 'caststate' },
        CastState: {
          NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE',
          NOT_CONNECTED: 'NOT_CONNECTED',
        },
        RemotePlayerEventType: { ANY_CHANGE: 'anyChanged' },
      },
    },
    chrome: {
      cast: {
        AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' },
        Image: class {
          constructor(readonly url: string) {}
        },
        media: {
          StreamType: { BUFFERED: 'BUFFERED' },
          HlsSegmentFormat: { TS: 'ts' },
          HlsVideoSegmentFormat: { MPEG2_TS: 'mpeg2_ts' },
          GenericMediaMetadata: Plain,
          MediaInfo: class {
            constructor(
              readonly contentId: string,
              readonly contentType: string
            ) {}
          },
          LoadRequest: class {
            constructor(readonly media: unknown) {}
          },
        },
      },
    },
  } as unknown as CastGlobals
  return {
    globals,
    mediaSession,
    context,
    controller,
    player,
    loadMedia,
    endSession,
    changeListeners,
    stateListeners,
  }
}

const backendOf = (sdk: ReturnType<typeof fakeSdk>, isSupported = true) =>
  createGoogleCastBackend({
    loadSdk: async () => sdk.globals,
    origin: () => 'https://anidev.app',
    isSupported: () => isSupported,
  })

describe('Google Cast backend', () => {
  it('loads nothing while watching: availability is unknown on Chromium, none elsewhere', () => {
    const loadSdk = vi.fn()
    const h = hooks()
    createGoogleCastBackend({ loadSdk, isSupported: () => true }).watch(
      target,
      h
    )
    expect(h.onAvailability).toHaveBeenCalledWith('unknown')
    expect(loadSdk).not.toHaveBeenCalled()
    const other = hooks()
    createGoogleCastBackend({ loadSdk, isSupported: () => false }).watch(
      target,
      other
    )
    expect(other.onAvailability).toHaveBeenCalledWith('no')
  })

  it('casts the absolute HLS URL to the default receiver at the current position', async () => {
    const sdk = fakeSdk()
    const h = hooks()
    const control = await backendOf(sdk).start(target, h)
    expect(sdk.context.setOptions).toHaveBeenCalledWith(
      expect.objectContaining({ receiverApplicationId: 'CC1AD845' })
    )
    const request = sdk.loadMedia.mock.calls[0]?.[0] as {
      currentTime: number
      autoplay: boolean
      media: {
        contentId: string
        contentType: string
        hlsSegmentFormat?: string
        hlsVideoSegmentFormat?: string
        metadata: { title: string }
      }
    }
    expect(request.media.contentId).toBe(
      'https://anidev.app/api/stream/42/1700/abc'
    )
    expect(request.media.contentType).toBe('application/x-mpegURL')
    // TS audio renditions would be read as packed AAC otherwise.
    expect(request.media.hlsSegmentFormat).toBe('ts')
    expect(request.media.hlsVideoSegmentFormat).toBe('mpeg2_ts')
    expect(request.media.metadata.title).toBe('Episode 2')
    expect(request.currentTime).toBe(30)
    expect(h.onConnecting).toHaveBeenCalled()
    expect(h.onConnected).toHaveBeenCalledWith('Living room')
    expect(control).toBeDefined()
  })

  it('leaves the HLS segment formats unset for progressive mp4', async () => {
    const sdk = fakeSdk()
    await backendOf(sdk).start({ ...target, format: 'mp4' }, hooks())
    const request = sdk.loadMedia.mock.calls[0]?.[0] as {
      media: { contentType: string; hlsSegmentFormat?: string }
    }
    expect(request.media.contentType).toBe('video/mp4')
    expect(request.media.hlsSegmentFormat).toBeUndefined()
  })

  it('does not connect when the user dismisses the picker', async () => {
    const sdk = fakeSdk('cancel')
    const h = hooks()
    expect(await backendOf(sdk).start(target, h)).toBeUndefined()
    expect(h.onDisconnected).toHaveBeenCalled()
    expect(h.onConnected).not.toHaveBeenCalled()
  })

  it('reports availability from the device scan', async () => {
    const sdk = fakeSdk()
    const h = hooks()
    await backendOf(sdk).start(target, h)
    sdk.stateListeners.forEach((l) => {
      l({ castState: 'NO_DEVICES_AVAILABLE' })
    })
    expect(h.onAvailability).toHaveBeenLastCalledWith('no')
    sdk.stateListeners.forEach((l) => {
      l({ castState: 'NOT_CONNECTED' })
    })
    expect(h.onAvailability).toHaveBeenLastCalledWith('yes')
  })

  it('reports the end of the session when the receiver disconnects', async () => {
    const sdk = fakeSdk()
    const h = hooks()
    await backendOf(sdk).start(target, h)
    sdk.stateListeners.forEach((l) => {
      l({ castState: 'NOT_CONNECTED' })
    })
    expect(h.onDisconnected).toHaveBeenCalled()
  })

  it('refuses an origin the receiver cannot reach and reports no target', async () => {
    const sdk = fakeSdk()
    const h = hooks()
    const backend = createGoogleCastBackend({
      loadSdk: async () => sdk.globals,
      origin: () => 'http://localhost:4321',
    })
    await expect(backend.start(target, h)).rejects.toThrow()
    expect(sdk.loadMedia).not.toHaveBeenCalled()
  })
})

describe('Google Cast control', () => {
  const connect = async () => {
    const sdk = fakeSdk()
    const control = await backendOf(sdk).start(target, hooks())
    if (!control) throw new Error('no control')
    return { sdk, control }
  }

  it('drives the receiver: toggle only when the state differs, seek, volume', async () => {
    const { sdk, control } = await connect()
    control.play()
    expect(sdk.controller.playOrPause).not.toHaveBeenCalled()
    control.pause()
    expect(sdk.controller.playOrPause).toHaveBeenCalledTimes(1)
    control.seek(90)
    expect(sdk.player.currentTime).toBe(90)
    expect(sdk.controller.seek).toHaveBeenCalled()
    control.setVolume(0.4)
    expect(sdk.player.volumeLevel).toBe(0.4)
    expect(sdk.controller.setVolumeLevel).toHaveBeenCalled()
  })

  it('reports time, status and the end of the receiver media', async () => {
    const { sdk, control } = await connect()
    const seen: string[] = []
    control.subscribe((change) => seen.push(change))
    sdk.player.currentTime = 1399
    sdk.changeListeners.forEach((l) => {
      l()
    })
    sdk.player.playerState = 'IDLE'
    sdk.mediaSession.idleReason = 'FINISHED'
    sdk.changeListeners.forEach((l) => {
      l()
    })
    expect(seen).toEqual(['time', 'status', 'ended'])
    expect(control.getSnapshot().isPlaying).toBe(false)
  })

  it('does not report the end when the receiver idles before knowing the duration', async () => {
    const { sdk, control } = await connect()
    const seen: string[] = []
    control.subscribe((change) => seen.push(change))
    sdk.player.duration = 0
    sdk.player.playerState = 'BUFFERING'
    sdk.changeListeners.forEach((l) => {
      l()
    })
    sdk.player.playerState = 'IDLE'
    sdk.mediaSession.idleReason = 'INTERRUPTED'
    sdk.changeListeners.forEach((l) => {
      l()
    })
    expect(seen).not.toContain('ended')
    expect(sdk.endSession).not.toHaveBeenCalled()
  })

  it('hands playback back at the start position when the receiver fails', async () => {
    const { sdk, control } = await connect()
    const seen: string[] = []
    control.subscribe((change) => seen.push(change))
    sdk.player.duration = 0
    sdk.player.playerState = 'BUFFERING'
    sdk.changeListeners.forEach((l) => {
      l()
    })
    sdk.player.playerState = 'IDLE'
    sdk.mediaSession.idleReason = 'ERROR'
    sdk.changeListeners.forEach((l) => {
      l()
    })
    expect(seen).not.toContain('ended')
    expect(sdk.endSession).toHaveBeenCalledWith(true)
    // The target started at 30 s; the failed receiver reports 0.
    expect(control.getSnapshot().position).toBe(30)
  })

  it('closes the session when the receiver refuses the media', async () => {
    const sdk = fakeSdk()
    sdk.loadMedia.mockResolvedValue('LOAD_FAILED')
    const h = hooks()
    await expect(backendOf(sdk).start(target, h)).rejects.toThrow('LOAD_FAILED')
    expect(sdk.endSession).toHaveBeenCalledWith(true)
  })

  it('loads the next media into the same session and ends it on demand', async () => {
    const { sdk, control } = await connect()
    await control.load({
      contentUrl: 'https://anidev.app/api/stream/43/1/b',
      contentType: 'application/x-mpegURL',
      title: 'Episode 3',
      startAt: 0,
    })
    expect(sdk.loadMedia).toHaveBeenCalledTimes(2)
    control.end()
    expect(sdk.endSession).toHaveBeenCalledWith(true)
  })
})
