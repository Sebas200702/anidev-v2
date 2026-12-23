/**
 * Contract between a route that accepts a WebSocket and the Bun server that
 * owns the socket.
 *
 * @module lib/ws/types
 */

/** Outcome of queueing a frame: `dropped` means the peer is too slow. */
export type WsSendResult = 'sent' | 'backpressure' | 'dropped' | 'closed'

/** What a session may do with its socket. */
export interface WsConnection {
  send(text: string): WsSendResult
  close(code?: number, reason?: string): void
}

/** What the server tells a session about its socket. */
export interface WsSession {
  /** A text frame from the client. */
  onMessage?(text: string): void
  /** The socket is gone (either side); release everything. Idempotent. */
  onClose(): void
}

/**
 * Starts a session on an upgraded socket. Called once, after the server
 * accepted the upgrade; it may be async (subscribing, reading a snapshot).
 */
export type WsAttach = (
  connection: WsConnection
) => WsSession | Promise<WsSession>
