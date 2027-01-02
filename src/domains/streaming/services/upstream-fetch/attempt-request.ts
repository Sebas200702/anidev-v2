/**
 * Single pinned connection attempt against one validated address.
 *
 * @module domains/streaming/services/upstream-fetch/attempt-request
 */
import http from 'node:http'
import https from 'node:https'
import { Readable } from 'node:stream'
import { type ResolvedAddress, rememberFamily } from './connect-order'

const NULL_BODY_STATUSES = new Set([101, 204, 205, 304])

// No `maxSockets`: a streamed body holds its socket, so a cap would queue the
// viewers of a busy host until their handshake times out.
const sharedHttpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 10_000,
  maxFreeSockets: 16,
  scheduling: 'lifo',
})
const sharedHttpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 10_000,
  maxFreeSockets: 16,
  scheduling: 'lifo',
})

const toWebHeaders = (raw: http.IncomingHttpHeaders): Headers => {
  const headers = new Headers()
  for (const [name, value] of Object.entries(raw)) {
    if (value === undefined) continue
    for (const item of Array.isArray(value) ? value : [value]) {
      headers.append(name, item)
    }
  }
  return headers
}

const toRequestHeaders = (init: RequestInit): Record<string, string> => {
  const headers: Record<string, string> = {}
  new Headers(init.headers).forEach((value, name) => {
    headers[name] = value
  })
  headers['accept-encoding'] = 'identity'
  return headers
}

const connectError = (hostname: string): NodeJS.ErrnoException =>
  Object.assign(new Error(`Connect timeout for ${hostname}`), {
    code: 'ETIMEDOUT',
  })

const CONNECT_FAILURES = new Set([
  'ETIMEDOUT',
  'ECONNREFUSED',
  'ENETUNREACH',
  'EHOSTUNREACH',
  'EADDRNOTAVAIL',
  // The machine has no IPv6 at all.
  'EAFNOSUPPORT',
])

/** Errors raised before any byte was exchanged: safe to retry elsewhere. */
export const isConnectFailure = (error: NodeJS.ErrnoException): boolean =>
  CONNECT_FAILURES.has(error.code ?? '')

export interface Attempt {
  url: URL
  init: RequestInit
  target: ResolvedAddress
  connectTimeoutMs: number
}

/** One request whose socket can only reach `target`. */
export const attemptRequest = ({
  url,
  init,
  target,
  connectTimeoutMs,
}: Attempt): Promise<Response> =>
  new Promise<Response>((resolvePromise, reject) => {
    const isHttps = url.protocol !== 'http:'
    const request = (isHttps ? https : http).request(
      url,
      {
        agent: isHttps ? sharedHttpsAgent : sharedHttpAgent,
        method: init.method ?? 'GET',
        headers: toRequestHeaders(init),
        lookup: ((_host: string, options: unknown, callback: never) => {
          const done = callback as (...args: unknown[]) => void
          if (
            typeof options === 'object' &&
            (options as { all?: boolean }).all === true
          )
            done(null, [target])
          else done(null, target.address, target.family)
        }) as never,
        signal: init.signal ?? undefined,
      },
      (response) => {
        const status = response.statusCode ?? 502
        const body = NULL_BODY_STATUSES.has(status)
          ? null
          : (Readable.toWeb(response) as unknown as ReadableStream)
        if (body === null) response.resume()
        resolvePromise(
          new Response(body, {
            status,
            headers: toWebHeaders(response.headers),
          })
        )
      }
    )
    request.on('socket', (socket) => {
      if (!socket.connecting) return
      const timer = setTimeout(
        () => request.destroy(connectError(url.hostname)),
        connectTimeoutMs
      )
      socket.once(isHttps ? 'secureConnect' : 'connect', () => {
        clearTimeout(timer)
        rememberFamily(url.hostname, target.family)
      })
      socket.once('close', () => clearTimeout(timer))
    })
    request.on('error', reject)
    request.end()
  })
