/**
 * Builds the Server-Sent Events response of a party room.
 *
 * @module domains/party/events/stream
 * @remarks
 * The channel is subscribed **before** the initial state is read, and live events
 * that arrive in between are held back and flushed after it. Reading first and
 * subscribing second would lose every event published in the gap.
 *
 * The caller authorizes the request (session and membership) before calling.
 */
import { SSE_HEARTBEAT_MS, SSE_RETRY_MS } from '@party/constants'
import type { PartyEvent } from '@party/schemas'
import { subscribeToRoom } from './hub'
import { SSE_KEEP_ALIVE, formatSseEvent } from './sse-format'

interface PartyEventStreamOptions {
  code: string
  /** The request's abort signal; aborting ends the stream and unsubscribes. */
  signal: AbortSignal
  /** Events describing the room right now, read after the subscription is live. */
  getInitialEvents?: () => Promise<PartyEvent[]>
  /** The stream's user; their own `left` event ends the stream. */
  userId?: string
  /** Read once subscribed: they may have been taken out just before. */
  isMember?: () => Promise<boolean>
  /** Told how to end the stream; returns what to call when it is over. */
  watch?: (close: () => void) => () => void
}

const STREAM_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  // Tells reverse proxies (Traefik/nginx) not to buffer the stream.
  'X-Accel-Buffering': 'no',
}

/** Being out is always announced, so nobody has to ask before every event. */
const isOwnLeave = (event: PartyEvent, userId?: string) => {
  if (event.type !== 'members' || !userId) return false
  const data = event.data as { action?: unknown; userId?: unknown } | null
  return data?.action === 'left' && data.userId === userId
}

export const createPartyEventStream = ({
  code,
  signal,
  getInitialEvents,
  userId,
  isMember,
  watch,
}: PartyEventStreamOptions): Response => {
  const encoder = new TextEncoder()
  let unsubscribe: (() => Promise<void>) | undefined
  let unwatch: (() => void) | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let isClosed = false
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | undefined

  const send = (chunk: string) => {
    if (!isClosed) controllerRef?.enqueue(encoder.encode(chunk))
  }

  const release = async () => {
    clearInterval(heartbeat)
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
    try {
      controllerRef?.close()
    } catch {
      // Already closed by the consumer.
    }
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controllerRef = controller
      signal.addEventListener('abort', () => void close(), { once: true })

      let isReady = false
      const held: PartyEvent[] = []
      const deliver = (event: PartyEvent) => {
        if (isOwnLeave(event, userId)) return void close()
        send(formatSseEvent(event))
        if (event.type === 'closed') void close()
      }

      send(`retry: ${SSE_RETRY_MS}\n\n`)
      unsubscribe = await subscribeToRoom(code, (event) => {
        if (isReady) deliver(event)
        else held.push(event)
      })

      if (isMember && !(await isMember().catch(() => false))) return close()

      for (const event of (await getInitialEvents?.()) ?? []) deliver(event)
      isReady = true
      for (const event of held) deliver(event)

      heartbeat = setInterval(() => send(SSE_KEEP_ALIVE), SSE_HEARTBEAT_MS)
      unwatch = watch?.(() => void close())
      // Dropped while it was being set up: nothing above may stay behind.
      if (signal.aborted) await close()
      if (isClosed) await release()
    },
    async cancel() {
      await close()
    },
  })

  return new Response(stream, { headers: STREAM_HEADERS })
}
