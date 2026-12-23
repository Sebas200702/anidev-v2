// biome-ignore-all lint/suspicious/noConsole: the Bun server runs outside the app, so it has no logger
/**
 * Bun-native WebSocket side of the server.
 *
 * @module server/websocket
 * @remarks
 * An Astro route authorizes the handshake and answers with a one-time ticket
 * (`@lib/ws`). {@link upgradeFromTicket} redeems it with `server.upgrade`, and
 * the handlers below drive the session the route attached. Nothing here knows
 * about rooms: the server only owns sockets, which is why it lives next to the
 * Bun entrypoint and not in a domain.
 */
import type { Server, ServerWebSocket, WebSocketHandler } from 'bun'
import {
  WS_TICKET_HEADER,
  type WsAttach,
  type WsConnection,
  type WsSession,
  takeTicket,
} from '@lib/ws'

const OPEN = 1
const CLOSE_SERVER_ERROR = 1011

export interface SocketData {
  attach: WsAttach
  session?: WsSession
  isClosed: boolean
}

const sockets = new Set<ServerWebSocket<SocketData>>()

const toConnection = (ws: ServerWebSocket<SocketData>): WsConnection => ({
  send: (text) => {
    if (ws.readyState !== OPEN) return 'closed'
    const sent = ws.send(text)
    if (sent === -1) return 'backpressure'
    return sent === 0 ? 'dropped' : 'sent'
  },
  close: (code, reason) => ws.close(code, reason),
})

/**
 * Upgrades the request when the Astro response carries a valid ticket.
 *
 * @returns `true` when the socket was upgraded (answer with `undefined`), or
 * the response to send otherwise
 */
export const upgradeFromTicket = (
  request: Request,
  response: Response,
  server: Server<SocketData>
): true | Response => {
  const ticket = response.headers.get(WS_TICKET_HEADER)
  if (!ticket) return response
  const attach = takeTicket(ticket)
  if (!attach) return new Response('Gone', { status: 410 })
  const upgraded = server.upgrade(request, {
    data: { attach, isClosed: false },
  })
  return upgraded ? true : new Response('Upgrade failed', { status: 426 })
}

export const websocket: WebSocketHandler<SocketData> = {
  // Room events are small and the client sends nothing: keep both tight.
  maxPayloadLength: 4 * 1024,
  perMessageDeflate: false,
  async open(ws) {
    sockets.add(ws)
    const session = await ws.data.attach(toConnection(ws))
    if (ws.data.isClosed) session.onClose()
    else ws.data.session = session
  },
  message(ws, message) {
    ws.data.session?.onMessage?.(String(message))
  },
  close(ws) {
    sockets.delete(ws)
    ws.data.isClosed = true
    ws.data.session?.onClose()
  },
  error(error, ws) {
    console.error('[server] WebSocket error', error)
    ws.close(CLOSE_SERVER_ERROR, 'error')
  },
}

/** Tells every client to reconnect (used on shutdown: 1012 "service restart"). */
export const closeAllSockets = (code: number, reason: string) => {
  for (const ws of sockets) ws.close(code, reason)
}
