/**
 * The part of the Cast receiver SDK the TV screen uses.
 *
 * @module domains/player/components/cast-tv/sdk-types
 */
import type { TvTrack } from '@player/cast/tv-tracks'

export interface LoadRequest {
  activeTrackIds?: number[]
  media?: { tracks?: TvTrack[] }
}

interface PlayerManager {
  getPlayerState(): string
  getCurrentTimeSec(): number
  getDurationSec(): number
  getMediaInformation(): { tracks?: TvTrack[] } | undefined
  play(): void
  pause(): void
  seek(seconds: number): void
  addEventListener(type: string, listener: () => void): void
  setMessageInterceptor(
    type: string,
    interceptor: (request: LoadRequest) => LoadRequest
  ): void
}

export interface CastReceiver {
  framework: {
    CastReceiverContext: {
      getInstance(): {
        getPlayerManager(): PlayerManager
        addCustomMessageListener(
          namespace: string,
          listener: (event: { data: unknown }) => void
        ): void
        sendCustomMessage(
          namespace: string,
          senderId: string | undefined,
          data: unknown
        ): void
        start(options: Record<string, unknown>): void
      }
    }
    events: {
      EventType: {
        PLAYING: string
        PLAYER_LOAD_COMPLETE: string
        ERROR: string
      }
    }
    messages: {
      MessageType: { LOAD: string; EDIT_TRACKS_INFO: string }
    }
    system: { MessageType: { JSON: string } }
  }
}
