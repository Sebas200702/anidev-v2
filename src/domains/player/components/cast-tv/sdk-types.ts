/**
 * The part of the Cast receiver SDK the TV screen uses.
 *
 * @module domains/player/components/cast-tv/sdk-types
 */
import type { TvTrack } from '@player/cast/tv-tracks'
import type { StatusMetadata } from './status'

export interface LoadRequest {
  activeTrackIds?: number[]
  textTrackStyle?: unknown
  currentTime?: number
  autoplay?: boolean
  customData?: Record<string, unknown>
  playbackRate?: number
  media?: {
    contentId?: string
    contentType?: string
    streamType?: string
    hlsSegmentFormat?: string
    hlsVideoSegmentFormat?: string
    tracks?: TvTrack[]
    metadata?: StatusMetadata & Record<string, unknown>
  }
}

export interface MediaStatusMessage {
  playerState?: string
  idleReason?: string
}

export interface PlayerManager {
  getPlayerState(): string
  getCurrentTimeSec(): number
  getDurationSec(): number
  getPlaybackRate?(): number
  getMediaInformation(): { tracks?: TvTrack[] } | undefined
  play(): void
  load(request: LoadRequest): unknown
  pause(): void
  seek(seconds: number): void
  addEventListener(
    type: string,
    listener: (event?: {
      endedReason?: string
      detailedErrorCode?: number
    }) => void
  ): void
  setMessageInterceptor<Message = LoadRequest>(
    type: string,
    interceptor: (message: Message) => Message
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
        /** Line other devices show under the app name. */
        setApplicationState(statusText: string): void
        sendCustomMessage(
          namespace: string,
          senderId: string | undefined,
          data: unknown
        ): void
        start(options: Record<string, unknown>): void
        stop(): void
        getSenders(): readonly unknown[]
        addEventListener(
          type: string,
          listener: (event?: { reason?: string }) => void
        ): void
        /** Replaces closing the receiver when its last sender disconnects. */
        setLastSenderDisconnectedHandler?(handler: () => void): void
      }
    }
    events: {
      EventType: {
        PLAYING: string
        PLAYER_LOAD_COMPLETE: string
        ERROR: string
        MEDIA_FINISHED: string
      }
    }
    messages: {
      MessageType: {
        LOAD: string
        EDIT_TRACKS_INFO: string
        MEDIA_STATUS: string
      }
    }
    system: {
      MessageType: { JSON: string }
      EventType: {
        SENDER_CONNECTED: string
        SENDER_DISCONNECTED: string
        SHUTDOWN: string
      }
    }
  }
}
