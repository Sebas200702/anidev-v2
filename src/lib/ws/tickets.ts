/**
 * One-time upgrade tickets handed from an Astro route to the Bun server.
 *
 * @module lib/ws/tickets
 * @remarks
 * The Astro pipeline (middleware, session, rate limit, authorization) runs for
 * the upgrade request like for any other. The route then answers
 * `101`-to-be with {@link acceptUpgrade}: an empty `204` carrying an opaque
 * ticket id in {@link WS_TICKET_HEADER}. The server entry sees the header on the
 * *response*, takes the ticket and calls `server.upgrade`. Closures cannot
 * travel in a header, so the registry lives on `globalThis`, which the bundled
 * app and the server entry share. Tickets are single use and expire.
 */
import type { WsAttach } from './types'

export const WS_TICKET_HEADER = 'x-ws-ticket'
export const WS_TICKET_TTL_MS = 10_000

const REGISTRY = Symbol.for('anidev.ws.tickets')

type Registry = Map<
  string,
  { attach: WsAttach; timer: ReturnType<typeof setTimeout> }
>

const registry = (): Registry => {
  const holder = globalThis as unknown as { [REGISTRY]?: Registry }
  holder[REGISTRY] ??= new Map()
  return holder[REGISTRY]
}

/** Answer of a route that authorized a socket: the server upgrades on it. */
export const acceptUpgrade = (attach: WsAttach): Response => {
  const id = crypto.randomUUID()
  const tickets = registry()
  const timer = setTimeout(() => tickets.delete(id), WS_TICKET_TTL_MS)
  tickets.set(id, { attach, timer })
  return new Response(null, {
    status: 204,
    headers: { [WS_TICKET_HEADER]: id },
  })
}

/** Redeems a ticket exactly once; `undefined` when unknown or expired. */
export const takeTicket = (id: string | null): WsAttach | undefined => {
  if (!id) return undefined
  const tickets = registry()
  const entry = tickets.get(id)
  if (!entry) return undefined
  clearTimeout(entry.timer)
  tickets.delete(id)
  return entry.attach
}
