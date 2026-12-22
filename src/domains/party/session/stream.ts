/**
 * The room's event stream, with its own idea of when to give up.
 *
 * @module domains/party/session/stream
 * @remarks
 * `EventSource` reconnects by itself after a dropped connection and the server
 * starts every connection with a fresh snapshot. It gives up only when the
 * server answers with an error; the caller then finds out why.
 */
import type { RoomEvent } from './event-types'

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

export interface StreamHandlers {
  onEvent: (event: RoomEvent) => void
  /** Open and receiving. */
  onLive: () => void
  /** Dropped; the browser is trying again. */
  onDropped: () => void
  /** The server refused the connection. */
  onRefused: () => void
}

/** Opens the stream; returns how to close it. */
export const openStream = (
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
