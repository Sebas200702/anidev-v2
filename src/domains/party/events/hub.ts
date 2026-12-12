/**
 * In-process fan-out of room events from Dragonfly Pub/Sub to SSE streams.
 *
 * @module domains/party/events/hub
 * @remarks
 * One shared subscriber connection serves every room of the process, and a room
 * channel is subscribed only while it has at least one local handler. That keeps
 * the connection count constant no matter how many members are watching.
 */
import { redis } from '@lib/cache'
import { logger } from '@utils/logger-util'
import { partyLiveStateError } from '@party/errors'
import { type PartyEvent, partyEventSchema } from '@party/schemas'
import type { Redis } from 'ioredis'
import { partyChannelFor } from './channel'

type Handler = (event: PartyEvent) => void

const handlersByChannel = new Map<string, Set<Handler>>()
const pendingSubscriptions = new Map<string, Promise<unknown>>()
let subscriber: Redis | undefined

const dispatch = (channel: string, raw: string) => {
  const handlers = handlersByChannel.get(channel)
  if (!handlers?.size) return
  let parsed: ReturnType<typeof partyEventSchema.safeParse>
  try {
    parsed = partyEventSchema.safeParse(JSON.parse(raw))
  } catch {
    return
  }
  if (!parsed.success) return
  for (const handler of handlers) handler(parsed.data)
}

const getSubscriber = (): Redis => {
  if (subscriber) return subscriber
  // The shared client is lazy, has no offline queue and a command timeout;
  // a long-lived subscriber needs to connect on its own and queue its
  // (re)subscriptions while reconnecting.
  subscriber = redis.duplicate({
    lazyConnect: false,
    enableOfflineQueue: true,
    commandTimeout: undefined,
  })
  subscriber.on('message', dispatch)
  subscriber.on('error', (error: unknown) => {
    logger.warn({ err: error }, 'Party subscriber connection error')
  })
  return subscriber
}

/**
 * Registers `handler` for the events of `code`.
 *
 * @returns An idempotent function that removes the handler and, when it was the
 * last one, unsubscribes the channel.
 * @throws InfraError `CACHE_ERROR` when the channel cannot be subscribed; the
 * handler is not left registered.
 */
export const subscribeToRoom = async (
  code: string,
  handler: Handler
): Promise<() => Promise<void>> => {
  const channel = partyChannelFor(code)
  const handlers = handlersByChannel.get(channel) ?? new Set<Handler>()
  handlers.add(handler)
  handlersByChannel.set(channel, handlers)

  try {
    let pending = pendingSubscriptions.get(channel)
    if (!pending) {
      pending = getSubscriber().subscribe(channel)
      pendingSubscriptions.set(channel, pending)
    }
    await pending
  } catch (error) {
    handlers.delete(handler)
    if (handlers.size === 0) handlersByChannel.delete(channel)
    pendingSubscriptions.delete(channel)
    throw partyLiveStateError('[SUBSCRIBE_PARTY_ROOM]', { code }, error)
  }

  let active = true
  return async () => {
    if (!active) return
    active = false
    handlers.delete(handler)
    if (handlers.size > 0) return
    handlersByChannel.delete(channel)
    pendingSubscriptions.delete(channel)
    try {
      await getSubscriber().unsubscribe(channel)
    } catch (error) {
      logger.warn({ err: error, code }, 'Party room unsubscribe failed')
    }
  }
}
