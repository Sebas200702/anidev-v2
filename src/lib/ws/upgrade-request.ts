/**
 * Checks of a WebSocket handshake that the framework does not do.
 *
 * @module lib/ws/upgrade-request
 * @remarks
 * Browsers always send `Origin` on a WebSocket handshake and the cookie
 * session rides along, so a page on another site could open the socket as the
 * visitor (cross-site WebSocket hijacking). Astro's CSRF check only covers
 * form posts, hence the explicit same-host check here. Hosts are compared, not
 * origins: behind a TLS-terminating proxy the scheme seen by the server differs.
 */

/**
 * @param request - The handshake request
 * @returns A refusal (`426` when it is not an upgrade, `403` for a foreign
 * `Origin`), or `undefined` when the handshake may go on
 */
export const refuseBadUpgrade = (request: Request): Response | undefined => {
  if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
    return new Response('Upgrade Required', {
      status: 426,
      headers: { Upgrade: 'websocket' },
    })
  }
  const origin = request.headers.get('origin')
  if (!origin) return undefined
  try {
    if (new URL(origin).host === new URL(request.url).host) return undefined
  } catch {
    // Malformed Origin: refused below.
  }
  return new Response('Forbidden', { status: 403 })
}
