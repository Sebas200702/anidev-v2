/**
 * Transport-neutral feed of a party room: snapshot, then live events.
 *
 * @module domains/party/events/room-feed
 * @remarks
 * The channel is subscribed **before** the initial state is read, and live events
 * that arrive in between are held back and flushed after it. Reading first and
 * subscribing second would lose every event published in the gap. SSE and
 * WebSocket transports both run on this; they only differ in how a frame is
 * written and how the connection is ended.
 *
 * The caller authorizes the request (session and membership) before calling.
 */
import type { PartyEvent } from '@party/schemas'
import { subscribeToRoom } from './hub'

export interface RoomFeedOptions {
  code: string
  /** Writes one event to the client. */
  deliver: (event: PartyEvent) => void
  /** The feed ended by itself; end the connection (called once, after release). */
  onEnd: () => void
  /** Events describing the room right now, read after the subscription is live. */
  getInitialEvents?: () => Promise<PartyEvent[]>
  /** The feed's user; their own `left` event ends the feed. */
  userId?: string
  /** Read once subscribed: they may have been taken out just before. */
  isMember?: () => Promise<boolean>
  /** Told how to end the feed; returns what to call when it is over. */
  watch?: (close: () => void) => () => void
}

export interface RoomFeed {
  /** Subscribes, then delivers the snapshot and the events held meanwhile. */
  start: () => Promise<void>
  /** Unsubscribes and ends the feed. Idempotent. */
  close: () => Promise<void>
  readonly isClosed: boolean
}

/** Being out is always announced, so nobody has to ask before every event. */
const isOwnLeave = (event: PartyEvent, userId?: string) => {
  if (event.type !== 'members' || !userId) return false
  const data = event.data as { action?: unknown; userId?: unknown } | null
  return data?.action === 'left' && data.userId === userId
}

export const createRoomFeed = ({
  code,
  deliver,
  onEnd,
  getInitialEvents,
  userId,
  isMember,
  watch,
}: RoomFeedOptions): RoomFeed => {
  let unsubscribe: (() => Promise<void>) | undefined
  let unwatch: (() => void) | undefined
  let isClosed = false

  const release = async () => {
    unwatch?.()
    const stop = unsubscribe
    unwatch = undefined
    unsubscribe = undefined
    await stop?.()
  }

  const close = async () => {
    if (isClosed) return
    isClosed = true
    await release()
    onEnd()
  }

  const start = async () => {
    let isReady = false
    const held: PartyEvent[] = []
    const push = (event: PartyEvent) => {
      if (isClosed) return
      if (isOwnLeave(event, userId)) return void close()
      deliver(event)
      if (event.type === 'closed') void close()
    }

    unsubscribe = await subscribeToRoom(code, (event) => {
      if (isReady) push(event)
      else held.push(event)
    })

    if (isMember && !(await isMember().catch(() => false))) return close()

    for (const event of (await getInitialEvents?.()) ?? []) push(event)
    isReady = true
    for (const event of held) push(event)

    unwatch = watch?.(() => void close())
    // Dropped while it was being set up: nothing above may stay behind.
    if (isClosed) await release()
  }

  return {
    start,
    close,
    get isClosed() {
      return isClosed
    },
  }
}
