/**
 * Fetch transport that connects only to a validated public IP.
 *
 * @module domains/streaming/services/upstream-fetch/pinned-fetch
 * @remarks
 * `assertSafeExternalUrlResolved` resolves a hostname and checks the answer,
 * but `fetch` then resolves it again, so a record that alternates between a
 * public and a private address (DNS rebinding) can pass the check and still
 * connect internally. This transport closes that window: the address the socket
 * connects to is the one validated here, through the `lookup` hook of
 * `node:https`. Hostnames are no longer allow-listed, so the guard has to hold
 * at connect time.
 *
 * Responses are not decoded: `Accept-Encoding` is forced to `identity` so the
 * body bytes match what `Response` consumers expect.
 */
import { lookup as dnsLookup } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { Readable } from 'node:stream'
import { isPrivateAddress } from '@shared/utils/ip-range'

interface ResolvedAddress {
  address: string
  family: number
}

type Resolver = (hostname: string) => Promise<ResolvedAddress[]>
type LookupCallback = (
  error: NodeJS.ErrnoException | null,
  address: string | ResolvedAddress[],
  family?: number
) => void

export interface PinnedFetchOptions {
  /** Resolves a hostname to every address it currently has. */
  resolve?: Resolver
  /** Returns `true` for an address that must never be contacted. */
  isPrivate?: (address: string) => boolean
}

const NULL_BODY_STATUSES = new Set([101, 204, 205, 304])

const resolveAll: Resolver = (hostname) =>
  new Promise((resolve, reject) => {
    dnsLookup(hostname, { all: true }, (error, addresses) =>
      error ? reject(error) : resolve(addresses)
    )
  })

const unsafeAddress = (hostname: string): NodeJS.ErrnoException =>
  Object.assign(new Error(`Unsafe upstream address for ${hostname}`), {
    code: 'EUNSAFEADDR',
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

const requestUrlOf = (input: string | URL | Request): string => {
  if (typeof input === 'string') return input
  return input instanceof URL ? input.href : input.url
}

/**
 * Builds a `fetch`-shaped function whose sockets only reach validated public
 * addresses. Redirects are never followed (the caller validates each hop).
 */
export const createPinnedFetch = (
  options: PinnedFetchOptions = {}
): typeof fetch => {
  const resolve = options.resolve ?? resolveAll
  const isPrivate = options.isPrivate ?? isPrivateAddress

  const lookup = (
    hostname: string,
    lookupOptions: { all?: boolean } | number | undefined,
    callback: LookupCallback
  ): void => {
    resolve(hostname).then(
      (addresses) => {
        if (
          addresses.length === 0 ||
          addresses.some(({ address }) => isPrivate(address))
        ) {
          callback(unsafeAddress(hostname), [])
          return
        }
        const wantsAll =
          typeof lookupOptions === 'object' && lookupOptions?.all === true
        if (wantsAll) callback(null, addresses)
        else callback(null, addresses[0].address, addresses[0].family)
      },
      (error: NodeJS.ErrnoException) => callback(error, [])
    )
  }

  return ((input: string | URL | Request, init: RequestInit = {}) =>
    new Promise<Response>((resolvePromise, reject) => {
      const url = new URL(requestUrlOf(input))
      const client = url.protocol === 'http:' ? http : https
      const request = client.request(
        url,
        {
          method: init.method ?? 'GET',
          headers: toRequestHeaders(init),
          lookup: lookup as never,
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
      request.on('error', reject)
      request.end()
    })) as typeof fetch
}

/** Production transport: public addresses only, resolved at connect time. */
export const pinnedFetch: typeof fetch = createPinnedFetch()
