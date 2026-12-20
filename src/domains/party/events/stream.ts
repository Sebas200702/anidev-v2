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
import { createMembershipGate } from './membership-gate'
import { SSE_KEEP_ALIVE, formatSseEvent } from './sse-format'

interface PartyEventStreamOptions {
  code: string
  /** The request's abort signal; aborting ends the stream and unsubscribes. */
  signal: AbortSignal
  /** Events describing the room right now, read after the subscription is live. */
  getInitialEvents?: () => Promise<PartyEvent[]>
  /** The stream's user; their own `left` event ends the stream. */
  userId?: string
  /** Current membership; checked before each live event is delivered. */
  isMember?: () => Promise<boolean>
}

const STREAM_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  // Tells reverse proxies (Traefik/nginx) not to buffer the stream.
  'X-Accel-Buffering': 'no',
}

export const createPartyEventStream = ({
  code,
  signal,
  getInitialEvents,
  userId,
  isMember,
}: PartyEventStreamOptions): Response => {
  const encoder = new TextEncoder()
  let unsubscribe: (() => Promise<void>) | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let isClosed = false
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | undefined

  const send = (chunk: string) => {
    if (!isClosed) controllerRef?.enqueue(encoder.encode(chunk))
  }

  const close = async () => {
    if (isClosed) return
    isClosed = true
    clearInterval(heartbeat)
    await unsubscribe?.()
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

      const gate = createMembershipGate({ userId, isMember })
      // Live events go through one chain so the async gate keeps their order.
      let chain: Promise<void> = Promise.resolve()
      const deliverLive = (event: PartyEvent) => {
        chain = chain.then(async () => {
          if (isClosed) return
          if ((await gate(event)) === 'close') return close()
          deliver(event)
        })
      }

      let isReady = false
      const held: PartyEvent[] = []
      const deliver = (event: PartyEvent) => {
        send(formatSseEvent(event))
        if (event.type === 'closed') void close()
      }

      send(`retry: ${SSE_RETRY_MS}\n\n`)
      unsubscribe = await subscribeToRoom(code, (event) => {
        if (isReady) deliverLive(event)
        else held.push(event)
      })

      for (const event of (await getInitialEvents?.()) ?? []) deliver(event)
      isReady = true
      for (const event of held) deliverLive(event)

      heartbeat = setInterval(() => send(SSE_KEEP_ALIVE), SSE_HEARTBEAT_MS)
      if (signal.aborted) await close()
    },
    async cancel() {
      await close()
    },
  })

  return new Response(stream, { headers: STREAM_HEADERS })
}
