/**
 * Callbacks of the room's event stream, whichever transport carries it.
 *
 * @module domains/party/session/stream-types
 */
import type { RoomEvent } from './event-types'

export interface StreamHandlers {
  onEvent: (event: RoomEvent) => void
  /** Open and receiving. */
  onLive: () => void
  /** Dropped; the transport is trying again. */
  onDropped: () => void
  /** The server refused the connection. */
  onRefused: () => void
}
