// biome-ignore-all lint/suspicious/noConsole: the Bun server runs outside the app, so it has no env schema or logger
/**
 * Graceful shutdown of the Bun server.
 *
 * @module server/shutdown
 * @remarks
 * On `SIGTERM`/`SIGINT` the server stops accepting connections, tells the open
 * WebSockets to reconnect elsewhere (close code 1012, "service restart"), and
 * waits for in-flight requests. Long-lived streams (SSE) would hold it open
 * forever, so after `graceMs` it is forced.
 */
import type { Server } from 'bun'

export const SERVICE_RESTART_CODE = 1012

interface ShutdownOptions {
  /** Called first, to close the sockets the server does not track itself. */
  onStop?: () => void
  graceMs?: number
}

export const installShutdown = (
  server: Server<unknown>,
  { onStop, graceMs = 10_000 }: ShutdownOptions = {}
): (() => Promise<void>) => {
  let stopping: Promise<void> | undefined

  const stop = (): Promise<void> => {
    stopping ??= (async () => {
      onStop?.()
      const forced = setTimeout(() => void server.stop(true), graceMs)
      await server.stop()
      clearTimeout(forced)
    })()
    return stopping
  }

  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      console.log(`[server] ${signal} received, shutting down`)
      void stop().finally(() => process.exit(0))
    })
  }
  return stop
}
