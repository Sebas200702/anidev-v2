// biome-ignore-all lint/style/noProcessEnv: the Bun server runs outside the app, so it has no env schema or logger
// biome-ignore-all lint/suspicious/noConsole: the Bun server runs outside the app, so it has no env schema or logger
/**
 * Server entrypoint of the production build (`dist/server/entry.mjs`).
 *
 * @module server/astro-entry
 * @remarks
 * Registered as the adapter's `serverEntrypoint` in `astro.config.mjs`, so
 * `astro build` bundles it with the Astro app. It serves that app from
 * `Bun.serve` (Bun owns the HTTP server, which is what makes Bun-native
 * WebSockets possible) instead of the Node `http` server of `@astrojs/node`.
 * `HOST`, `PORT`, `SERVER_CERT_PATH` and `SERVER_KEY_PATH` behave as before;
 * `ASTRO_NODE_AUTOSTART=disabled` imports the module without listening.
 */
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from 'astro/app/entrypoint'
import { setGetEnv } from 'astro/env/setup'
import { createRequestHandler } from './request-handler'
import { SERVICE_RESTART_CODE, installShutdown } from './shutdown'
import { createStaticHandler } from './static-files'
import { type SocketData, closeAllSockets, websocket } from './websocket'

/** `dist/client`, found from wherever the bundler placed this code. */
const resolveClientDir = (metaUrl: string): string => {
  let dir = dirname(fileURLToPath(metaUrl))
  while (basename(dir) !== 'server' && dirname(dir) !== dir) dir = dirname(dir)
  return join(dirname(dir), 'client')
}

setGetEnv((key) => process.env[key])

const app = createApp({ streaming: true })
const clientDir = resolveClientDir(import.meta.url)

export const startServer = () => {
  const port = process.env.PORT ? Number(process.env.PORT) : 4321
  const hostname = process.env.HOST ?? 'localhost'
  const { SERVER_CERT_PATH, SERVER_KEY_PATH } = process.env
  const handle = createRequestHandler({
    app,
    clientDir,
    serveStatic: createStaticHandler(clientDir),
  })

  const server = Bun.serve<SocketData>({
    hostname,
    port,
    // Streams (HLS segments, SSE) may stay quiet longer than Bun's 10 s default.
    idleTimeout: 255,
    tls:
      SERVER_CERT_PATH && SERVER_KEY_PATH
        ? { cert: Bun.file(SERVER_CERT_PATH), key: Bun.file(SERVER_KEY_PATH) }
        : undefined,
    fetch: (request, bunServer) => handle(request, bunServer),
    websocket,
  })
  installShutdown(server, {
    onStop: () => closeAllSockets(SERVICE_RESTART_CODE, 'service restart'),
  })
  console.log(`[server] Listening on ${server.url}`)
  return server
}

if (process.env.ASTRO_NODE_AUTOSTART !== 'disabled') startServer()
