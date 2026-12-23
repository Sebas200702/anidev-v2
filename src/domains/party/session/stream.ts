/**
 * The room's event stream: WebSocket first, SSE when the socket cannot work.
 *
 * @module domains/party/session/stream
 * @remarks
 * Both transports carry the same events and start every connection with a
 * snapshot, so the caller never knows which one it got. See
 * {@link openWebSocketStream} for when SSE takes over.
 */
import { openEventSourceStream } from './stream-sse'
import type { StreamHandlers } from './stream-types'
import { openWebSocketStream } from './stream-ws'

export type { StreamHandlers } from './stream-types'

/** Opens the stream; returns how to close it. */
export const openStream = (
  code: string,
  handlers: StreamHandlers
): (() => void) => {
  if (typeof WebSocket === 'undefined') {
    return openEventSourceStream(code, handlers)
  }
  let closeSse: (() => void) | undefined
  const closeSocket = openWebSocketStream(code, handlers, () => {
    closeSse = openEventSourceStream(code, handlers)
  })
  return () => {
    closeSocket()
    closeSse?.()
  }
}
