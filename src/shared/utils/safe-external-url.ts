/**
 * Validates that a URL is safe to fetch from the server side.
 *
 * @module shared/utils/safe-external-url
 * @remarks
 * Only HTTPS absolute URLs are allowed, without embedded credentials, and never
 * pointing at loopback, private, link-local or metadata addresses.
 * {@link assertSafeExternalUrl} checks the literal; the async
 * {@link assertSafeExternalUrlResolved} additionally resolves the hostname so a
 * public name that points at a private address (DNS rebinding) is refused.
 */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { isPrivateAddress } from './ip-range'

const unsafeUrl = (value: string): DomainError =>
  new DomainError(ErrorCodes.INVALID_IMAGE_PATH, 'Unsafe external URL', {
    url: value,
  })

const BLOCKED_HOSTNAMES = new Set(['localhost', 'metadata.google.internal'])

/**
 * Parses `value` and returns its bare hostname, throwing when unsafe.
 *
 * @throws {DomainError} `INVALID_IMAGE_PATH` for any unsafe literal
 */
const parseSafeHostname = (value: string): string => {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw unsafeUrl(value)
  }

  if (url.protocol !== 'https:') throw unsafeUrl(value)
  if (url.username !== '' || url.password !== '') throw unsafeUrl(value)

  const rawHostname = url.hostname.toLowerCase()
  const hostname =
    rawHostname.startsWith('[') && rawHostname.endsWith(']')
      ? rawHostname.slice(1, -1)
      : rawHostname

  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.localhost')) {
    throw unsafeUrl(value)
  }

  if (isIP(hostname) !== 0 && isPrivateAddress(hostname)) {
    throw unsafeUrl(value)
  }

  return hostname
}

/**
 * Synchronously rejects URLs that are unsafe by their literal form.
 *
 * @param value - Absolute URL to check
 * @throws {DomainError} `INVALID_IMAGE_PATH` when unsafe
 */
export const assertSafeExternalUrl = (value: string): void => {
  parseSafeHostname(value)
}

/**
 * Literal check plus DNS resolution: every resolved address must be public.
 *
 * @param value - Absolute URL to check
 * @throws {DomainError} `INVALID_IMAGE_PATH` when unsafe or unresolvable
 * @remarks Run before every network hop, redirects included. A TOCTOU window
 * remains between this lookup and the socket connect; closing it needs a
 * connect-time pinned agent.
 */
export const assertSafeExternalUrlResolved = async (
  value: string
): Promise<void> => {
  const hostname = parseSafeHostname(value)
  if (isIP(hostname) !== 0) return

  let addresses: { address: string }[]
  try {
    addresses = await lookup(hostname, { all: true })
  } catch {
    throw unsafeUrl(value)
  }

  if (
    addresses.length === 0 ||
    addresses.some(({ address }) => isPrivateAddress(address))
  ) {
    throw unsafeUrl(value)
  }
}
