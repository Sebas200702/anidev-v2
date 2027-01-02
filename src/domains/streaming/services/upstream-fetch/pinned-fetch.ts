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
import { isPrivateAddress } from '@shared/utils/ip-range'
import {
  CONNECT_ATTEMPT_TIMEOUT_MS,
  DNS_CACHE_MAX,
  DNS_CACHE_TTL_MS,
} from './constants'
import { attemptRequest, isConnectFailure } from './attempt-request'
import { orderAddresses, type ResolvedAddress } from './connect-order'

type Resolver = (hostname: string) => Promise<ResolvedAddress[]>
export interface PinnedFetchOptions {
  /** Resolves a hostname to every address it currently has. */
  resolve?: Resolver
  /** Returns `true` for an address that must never be contacted. */
  isPrivate?: (address: string) => boolean
  /** Connect budget per address before the next one is tried. */
  connectTimeoutMs?: number
  /** How long validated public DNS answers stay cached. Default 60 s. */
  dnsCacheTtlMs?: number
}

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

const requestUrlOf = (input: string | URL | Request): string => {
  if (typeof input === 'string') return input
  return input instanceof URL ? input.href : input.url
}

/**
 * Builds a `fetch`-shaped function whose sockets only reach validated public
 * addresses. Redirects are never followed (the caller validates each hop).
 *
 * @remarks
 * Every address is validated before the first connect; candidates are then
 * tried one at a time (preferred family first), each with its own connect
 * budget, so a missing IPv6 route cannot fail a request.
 */
export const createPinnedFetch = (
  options: PinnedFetchOptions = {}
): typeof fetch => {
  const resolve = options.resolve ?? resolveAll
  const isPrivate = options.isPrivate ?? isPrivateAddress
  const connectTimeoutMs =
    options.connectTimeoutMs ?? CONNECT_ATTEMPT_TIMEOUT_MS
  const dnsCacheTtlMs = options.dnsCacheTtlMs ?? DNS_CACHE_TTL_MS
  const dnsCache = new Map<
    string,
    { addresses: ResolvedAddress[]; cachedAt: number }
  >()

  const resolveValidated = async (
    hostname: string
  ): Promise<ResolvedAddress[]> => {
    const cached = dnsCache.get(hostname)
    if (
      cached &&
      dnsCacheTtlMs > 0 &&
      Date.now() - cached.cachedAt < dnsCacheTtlMs
    ) {
      return cached.addresses
    }
    const addresses = await resolve(hostname)
    if (
      addresses.length === 0 ||
      addresses.some(({ address }) => isPrivate(address))
    ) {
      dnsCache.delete(hostname)
      throw unsafeAddress(hostname)
    }
    if (dnsCacheTtlMs > 0) {
      dnsCache.delete(hostname)
      dnsCache.set(hostname, { addresses, cachedAt: Date.now() })
      while (dnsCache.size > DNS_CACHE_MAX) {
        const oldest = dnsCache.keys().next().value
        if (oldest === undefined) break
        dnsCache.delete(oldest)
      }
    }
    return addresses
  }

  return (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(requestUrlOf(input))
    const addresses = await resolveValidated(url.hostname)
    const candidates = orderAddresses(url.hostname, addresses)
    let lastError: unknown
    for (const target of candidates) {
      try {
        return await attemptRequest({ url, init, target, connectTimeoutMs })
      } catch (error) {
        lastError = error
        if (init.signal?.aborted) break
        if (isConnectFailure(error as NodeJS.ErrnoException)) {
          dnsCache.delete(url.hostname)
          continue
        }
        break
      }
    }
    throw lastError
  }) as typeof fetch
}

/** Production transport: public addresses only, resolved at connect time. */
export const pinnedFetch: typeof fetch = createPinnedFetch()
