/**
 * `postMessage` protocol spoken with the YouTube embed.
 *
 * @module domains/player/engines/youtube/protocol
 */
import type { EngineStatus } from '@player/types'
import { YOUTUBE_STATE } from './constants'
import type { YouTubeInfo, YouTubeMessage } from './types'

/** Serialises a player command for the embed. */
export const buildCommand = (func: string, args: unknown[] = []): string =>
  JSON.stringify({ event: 'command', func, args })

/** Handshake that makes the embed start sending `infoDelivery`. */
export const buildListening = (): string =>
  JSON.stringify({ event: 'listening', id: 1, channel: 'widget' })

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const decode = (data: unknown): unknown => {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data)
  } catch {
    return undefined
  }
}

/** Decodes an inbound payload; unknown shapes yield `undefined`. */
export const parseMessage = (data: unknown): YouTubeMessage | undefined => {
  const message = decode(data)
  if (!isRecord(message)) return undefined
  const { event, info } = message
  if (event === 'onReady') return { type: 'ready' }
  if (event === 'onError') return { type: 'error' }
  if (event === 'onStateChange' && typeof info === 'number') {
    return { type: 'info', info: { playerState: info } }
  }
  const isDelivery = event === 'infoDelivery' || event === 'initialDelivery'
  if (isDelivery && isRecord(info))
    return { type: 'info', info: info as YouTubeInfo }
  return undefined
}

/** Maps a YouTube player state to an engine status. */
export const toStatus = (state: number): EngineStatus | undefined => {
  if (state === YOUTUBE_STATE.ended) return 'ended'
  if (state === YOUTUBE_STATE.playing) return 'playing'
  if (state === YOUTUBE_STATE.paused) return 'paused'
  if (state === YOUTUBE_STATE.buffering) return 'loading'
  if (state === YOUTUBE_STATE.cued) return 'ready'
  return undefined
}
