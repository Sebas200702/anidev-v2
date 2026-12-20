/**
 * Fake Google Cast Web Sender SDK shared by the cast tests.
 *
 * @module domains/player/__tests__/cast/google-sdk
 */
import type { CastGlobals } from '@player/cast/backends/sdk-types'
import { vi } from 'vitest'

/** A constructor that always yields `instance`. */
const constructing = (instance: object) =>
  vi.fn(function constructInstance() {
    return instance
  })

/** @param rejection - Code the SDK rejects `requestSession` with (picker dismissed) */
export const fakeSdk = (rejection: string | undefined = undefined) => {
  const loadMedia = vi.fn().mockResolvedValue(undefined)
  const endSession = vi.fn()
  const mediaSession = {
    idleReason: null as string | null,
    mediaSessionId: 7,
    editTracksInfo: vi.fn(),
  }
  const sdkState = { hasMediaSession: true }
  const sendMessage = vi.fn().mockResolvedValue(undefined)
  const session = {
    sendMessage,
    getCastDevice: () => ({ friendlyName: 'Living room' }),
    getMediaSession: () => (sdkState.hasMediaSession ? mediaSession : null),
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
    requestSession: vi.fn(() =>
      rejection ? Promise.reject(rejection) : Promise.resolve()
    ),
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
          TrackType: { TEXT: 'TEXT' },
          TextTrackType: { SUBTITLES: 'SUBTITLES' },
          Track: class {
            constructor(
              readonly trackId: number,
              readonly type: string
            ) {}
          },
          EditTracksInfoRequest: class {
            constructor(
              readonly activeTrackIds?: number[],
              readonly textTrackStyle?: unknown
            ) {}
          },
          TextTrackStyle: class {},
          TextTrackEdgeType: {
            NONE: 'NONE',
            OUTLINE: 'OUTLINE',
            DROP_SHADOW: 'DROP_SHADOW',
          },
          TextTrackFontGenericFamily: {
            SANS_SERIF: 'SANS_SERIF',
            SERIF: 'SERIF',
            MONOSPACED_SANS_SERIF: 'MONOSPACED_SANS_SERIF',
          },
          HlsSegmentFormat: { TS: 'ts' },
          HlsVideoSegmentFormat: { MPEG2_TS: 'mpeg2_ts' },
          GenericMediaMetadata: Plain,
          TvShowMediaMetadata: class TvShow {},
          MusicTrackMediaMetadata: class MusicTrack {},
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
    sdkState,
    sendMessage,
    context,
    controller,
    player,
    loadMedia,
    endSession,
    changeListeners,
    stateListeners,
  }
}
