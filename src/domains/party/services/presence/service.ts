/**
 * Who is here, told by the streams this process holds open.
 *
 * @module domains/party/services/presence/service
 * @remarks
 * An open stream is proof enough of being in the room, so one write for all of
 * them replaces a request per person. A connection can outlive its device
 * (no battery, no network), so the page still confirms itself now and then;
 * without that its stream is closed and a page that is alive opens another.
 */
import {
  PRESENCE_CONFIRM_SECONDS,
  PRESENCE_INTERVAL_SECONDS,
} from '@party/constants'
import { memberSeenRepository } from '@party/repositories/member'
import { logger } from '@utils/logger-util'
import type { OpenStream, Seat } from './types'

const streams = new Set<OpenStream>()
let timer: ReturnType<typeof setInterval> | undefined
let isBeating = false

const keyOf = ({ roomId, userId }: Seat) => `${roomId}:${userId}`

const streamsOf = (seat: Seat) =>
  [...streams].filter((stream) => keyOf(stream) === keyOf(seat))

/** Refreshes everyone with a stream; ends those of people no longer inside. */
export const beatPresence = async (): Promise<void> => {
  if (isBeating) return
  isBeating = true
  try {
    const oldest = Date.now() - PRESENCE_CONFIRM_SECONDS * 1000
    for (const stream of [...streams])
      if (stream.confirmedAt < oldest) stream.close()

    const here = [...streams].filter(({ isMuted }) => !isMuted)
    if (here.length === 0) return
    const seats = new Map(here.map((stream) => [keyOf(stream), stream]))
    const seen = await memberSeenRepository.touchAll([...seats.values()])
    const members = new Set(seen.map(keyOf))
    for (const stream of here) if (!members.has(keyOf(stream))) stream.close()
  } catch (error) {
    // Everybody has several of these to spare before being overdue.
    logger.warn({ err: error }, 'Party presence not saved')
  } finally {
    isBeating = false
  }
}

/**
 * Counts an open stream as its user being in the room.
 *
 * @param close - Ends the stream
 * @returns What to call when the stream is over
 */
export const watchPresence = (seat: Seat, close: () => void): (() => void) => {
  const { roomId, userId } = seat
  const stream: OpenStream = {
    roomId,
    userId,
    close,
    confirmedAt: Date.now(),
    isMuted: false,
  }
  streams.add(stream)
  if (!timer) {
    timer = setInterval(
      () => void beatPresence(),
      PRESENCE_INTERVAL_SECONDS * 1000
    )
    timer.unref()
  }
  return () => {
    streams.delete(stream)
    if (streams.size > 0) return
    clearInterval(timer)
    timer = undefined
  }
}

/** The page said it is still there. */
export const confirmPresence = (seat: Seat): void => {
  for (const stream of streamsOf(seat)) stream.confirmedAt = Date.now()
}

/**
 * The page said it is closing: its stream, which may take a while to drop,
 * stops counting. With two pages open there is no telling which one it was, and
 * the other still counts.
 */
export const mutePresence = (seat: Seat): void => {
  const [only, another] = streamsOf(seat)
  if (only && !another) only.isMuted = true
}
