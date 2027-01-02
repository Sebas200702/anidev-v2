/* eslint-disable no-console -- the Bun server runs outside the app, so it has no env schema or logger */
/**
 * Turns a `Request` into a `Response`: static files first, then Astro.
 *
 * @module server/request-handler
 * @remarks
 * The same order `@astrojs/node` standalone used: files in `dist/client`, then
 * the Astro app (which renders the 404 page for unmatched paths).
 */
import { join } from 'node:path'
import type { createApp } from 'astro/app/entrypoint'
import type { Server } from 'bun'
import { compressStreamText } from './compress-stream'
import { moveViewParam } from './view-param'
import { type SocketData, upgradeFromTicket } from './websocket'

type AstroApp = ReturnType<typeof createApp>
type StaticHandler = (request: Request) => Promise<Response | undefined>

interface RequestHandlerOptions {
  app: AstroApp
  serveStatic: StaticHandler
  /** Absolute path of `dist/client`. */
  clientDir: string
}

const PRERENDERED_ROUTE_TYPES = ['page', 'endpoint']

/** Reads a prerendered `404`/`500` page from disk instead of fetching it. */
const createErrorPageFetch =
  (clientDir: string) =>
  async (url: string): Promise<Response> => {
    const { pathname } = new URL(url)
    for (const status of [404, 500]) {
      if (
        !pathname.endsWith(`/${status}.html`) &&
        !pathname.endsWith(`/${status}/index.html`)
      ) {
        continue
      }
      for (const name of [`${status}.html`, `${status}/index.html`]) {
        const file = Bun.file(join(clientDir, name))
        if (await file.exists()) {
          return new Response(file, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        }
      }
    }
    return new Response(null, { status: 404 })
  }

export const createRequestHandler = ({
  app,
  serveStatic,
  clientDir,
}: RequestHandlerOptions) => {
  const prerenderedErrorPageFetch = createErrorPageFetch(clientDir)

  return async (request: Request, server: Server<SocketData>) => {
    try {
      decodeURI(new URL(request.url).pathname)
    } catch {
      return new Response('Bad request.', {
        status: 400,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }

    try {
      const file = await serveStatic(request)
      if (file) return file
      const viewed = moveViewParam(request)

      let routeData = app.match(viewed, true)
      if (
        routeData?.prerender &&
        PRERENDERED_ROUTE_TYPES.includes(routeData.type)
      ) {
        routeData = app.match(viewed)
      }
      const response = await app.render(viewed, {
        addCookieHeader: true,
        clientAddress: server.requestIP(request)?.address,
        prerenderedErrorPageFetch,
        ...(routeData ? { routeData } : {}),
      })
      // A route that accepted a WebSocket answers with a ticket; the socket
      // is upgraded here, where Bun owns it. Returning nothing completes it.
      const upgraded = upgradeFromTicket(request, response, server)
      if (upgraded === true) return undefined
      return await compressStreamText(request, upgraded)
    } catch (error) {
      console.error(`[server] Could not render ${request.url}`, error)
      return new Response('Internal Server Error', { status: 500 })
    }
  }
}
