/**
 * Adds who is inside and what plays to rooms.
 *
 * @module domains/party/services/preview/service
 * @remarks
 * What plays lives in Dragonfly and is best effort here: a room whose live
 * state cannot be read is listed without it instead of failing the page.
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'
import {
  type PublicPartyRoom,
  roomPeopleRepository,
} from '@party/repositories/room'
import { derivePosition } from '@party/utils/playback-position'
import { logger } from '@utils/logger-util'
import type { PartyRoomPreview } from './types'

type LivePreview = Pick<PartyRoomPreview, 'nowPlaying' | 'upNext'>

const NOTHING: LivePreview = { nowPlaying: null, upNext: null }

const readLive = async (code: string): Promise<LivePreview> => {
  try {
    const [queue, playback] = await Promise.all([
      queueStateStore.get(code),
      playbackStateStore.get(code),
    ])
    const item = playback?.uid ? queue.items[playback.uid] : undefined
    if (!playback || !item) return NOTHING
    const waiting = queue.order.slice(queue.order.indexOf(item.uid) + 1)
    const next = waiting[0] ? queue.items[waiting[0]] : undefined
    const { kind, title, subtitle, artworkUrl, durationSeconds } = item
    const position = derivePosition(playback, Date.now())
    return {
      nowPlaying: {
        kind,
        title,
        subtitle,
        artworkUrl,
        durationSeconds,
        position: durationSeconds
          ? Math.min(position, durationSeconds)
          : position,
        isPlaying: ['playing', 'loading'].includes(playback.status),
      },
      upNext: next ? { title: next.title, count: waiting.length } : null,
    }
  } catch (error) {
    logger.warn({ err: error, code }, 'Party preview without live state')
    return NOTHING
  }
}

/** The rooms, in the same order, with their people and what they play. */
export const previewRooms = async (
  rooms: readonly PublicPartyRoom[]
): Promise<PartyRoomPreview[]> => {
  const [people, live] = await Promise.all([
    roomPeopleRepository.forRooms(rooms.map(({ code }) => code)),
    Promise.all(rooms.map(({ code }) => readLive(code))),
  ])
  return rooms.map((room, index) => ({
    ...room,
    ...(people.get(room.code) ?? { memberCount: 0, people: [] }),
    ...(live[index] ?? NOTHING),
  }))
}
