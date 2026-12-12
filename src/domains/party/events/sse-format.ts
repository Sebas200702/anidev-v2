/**
 * Server-Sent Events framing.
 *
 * @module domains/party/events/sse-format
 */
import type { PartyEvent } from '@party/schemas'

/** Comment frame that keeps proxies from closing an idle connection. */
export const SSE_KEEP_ALIVE = ': keep-alive\n\n'

/**
 * Frames one event. `data` is a single JSON line, so it can never contain the
 * blank line that would end the frame early.
 */
export const formatSseEvent = (event: PartyEvent): string => {
  const id = event.revision === undefined ? '' : `id: ${event.revision}\n`
  return `${id}event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`
}
