/**
 * Builds the Server-Sent Events response of a party room.
 *
 * @module domains/party/events/stream
 * @remarks
 * Frames come from the transport-neutral {@link createRoomFeed}, which
 * subscribes before it reads the snapshot. This module only writes SSE frames,
 * the retry hint and the keep-alive comment, and ends the response.
 *
 * The caller authorizes the request (session and membership) before calling.
 */
import { SSE_HEARTBEAT_MS, SSE_RETRY_MS } from '@party/constants'
import type { PartyEvent } from '@party/schemas'
import { type RoomFeedOptions, createRoomFeed } from './room-feed'
import { SSE_KEEP_ALIVE, formatSseEvent } from './sse-format'

interface PartyEventStreamOptions
  extends Pick<
    RoomFeedOptions,
    'code' | 'getInitialEvents' | 'userId' | 'isMember' | 'watch'
  > {
  /** The request's abort signal; aborting ends the stream and unsubscribes. */
  signal: AbortSignal
}

const STREAM_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  // Tells reverse proxies (Traefik/nginx) not to buffer the stream.
  'X-Accel-Buffering': 'no',
}

export const createPartyEventStream = ({
  signal,
  ...feedOptions
}: PartyEventStreamOptions): Response => {
  const encoder = new TextEncoder()
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | undefined
  let isEnded = false

  const send = (chunk: string) => {
    if (!isEnded) controllerRef?.enqueue(encoder.encode(chunk))
  }

  const feed = createRoomFeed({
    ...feedOptions,
    deliver: (event: PartyEvent) => send(formatSseEvent(event)),
    onEnd: () => {
      isEnded = true
      clearInterval(heartbeat)
      try {
        controllerRef?.close()
      } catch {
        // Already closed by the consumer.
      }
    },
  })

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controllerRef = controller
      signal.addEventListener('abort', () => void feed.close(), { once: true })

      send(`retry: ${SSE_RETRY_MS}\n\n`)
      await feed.start()
      if (feed.isClosed) return

      heartbeat = setInterval(() => send(SSE_KEEP_ALIVE), SSE_HEARTBEAT_MS)
      // Dropped while it was being set up: nothing above may stay behind.
      if (signal.aborted) await feed.close()
    },
    async cancel() {
      await feed.close()
    },
  })

  return new Response(stream, { headers: STREAM_HEADERS })
}
