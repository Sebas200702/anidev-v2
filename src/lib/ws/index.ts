/**
 * Barrel for the WebSocket hand-off between Astro routes and the Bun server.
 *
 * @module lib/ws
 */
export { acceptUpgrade, takeTicket, WS_TICKET_HEADER } from './tickets'
export { refuseBadUpgrade } from './upgrade-request'
export type { WsAttach, WsConnection, WsSendResult, WsSession } from './types'
