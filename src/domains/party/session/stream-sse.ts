/**
 * The room's event stream over Server-Sent Events: the fallback transport.
 *
 * @module domains/party/session/stream-sse
 * @remarks
 * `EventSource` reconnects by itself after a dropped connection and the server
 * starts every connection with a fresh snapshot. It gives up only when the
 * server answers with an error; the caller then finds out why.
 */
import type { RoomEvent } from './event-types'
import type { StreamHandlers } from './stream-types'

const EVENT_NAMES: readonly RoomEvent['type'][] = [
  'room',
  'members',
  'chat',
  'queue',
  'playback',
  'command',
  'ask',
  'closed',
]

/** Opens the SSE stream; returns how to close it. */
export const openEventSourceStream = (
  code: string,
  handlers: StreamHandlers
): (() => void) => {
  const source = new EventSource(`/api/party-rooms/${code}/events`)
  const onMessage = (message: MessageEvent<string>) =>
    handlers.onEvent(JSON.parse(message.data) as RoomEvent)
  for (const name of EVENT_NAMES)
    source.addEventListener(name, onMessage as EventListener)
  source.onopen = () => handlers.onLive()
  source.onerror = () =>
    source.readyState === EventSource.CLOSED
      ? handlers.onRefused()
      : handlers.onDropped()
  return () => source.close()
}
