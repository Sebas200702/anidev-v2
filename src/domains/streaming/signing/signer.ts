/**
 * HMAC-SHA256 signing for `/api/stream` URLs.
 *
 * @module domains/streaming/signing/signer
 * @remarks
 * Signature scheme (approved plan): HMAC-SHA256 over `sourceId|expiry` with
 * `STREAM_SIGNING_SECRET`. The secret is **optional all-or-none** (owner
 * decision #2): when unset the signer refuses with the typed
 * `400→404 STREAM_NOT_CONFIGURED` error — the deployment never crashes at
 * import, and the route answers `404 STREAM_NOT_CONFIGURED` for every
 * request. The signature authorizes the DB lookup of the `episode_source` row
 * by its serial `id`; it does NOT cover the sealed blob, which is opaque and
 * additionally guarded by the per-host allow-list at serve time.
 *
 * Expiry is unix seconds embedded in the URL; a signature used after its
 * expiry is rejected with the same `401 SIGNATURE_INVALID` posture.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '@config/env'
import { STREAM_URL_TTL_SECONDS } from '../constants'
import { parseProxyPath, seal } from '../crypto'
import { streamNotConfigured, streamSignatureInvalid } from '../errors'

/** Computes the hex HMAC over `sourceId|expiry` with the configured secret. */
const hmacHex = (sourceId: string, expiry: string, secret: string): string =>
  createHmac('sha256', secret).update(`${sourceId}|${expiry}`).digest('hex')

/**
 * Signs a stream source reference.
 *
 * @param sourceId - Serial `episode_source.id` as it appears in the URL
 * @param expiry - Unix-seconds expiry as it appears in the URL
 * @returns 64-char hex HMAC
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const signStreamSource = (sourceId: string, expiry: string): string => {
  const secret = env.STREAM_SIGNING_SECRET
  if (!secret) throw streamNotConfigured()
  return hmacHex(sourceId, expiry, secret)
}

/**
 * Verifies a stream signature and its expiry (constant-time compare).
 *
 * @param sourceId - Serial id from the URL
 * @param expiry - Unix-seconds expiry from the URL
 * @param hmac - Hex HMAC from the URL
 * @param now - Current epoch ms; injectable for deterministic tests
 * @throws {DomainError} `SIGNATURE_INVALID` (HTTP 401) when the signature
 * mismatches, was minted for another source, or the URL expired
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const verifyStreamSignature = (
  sourceId: string,
  expiry: string,
  hmac: string,
  now = Date.now()
): void => {
  const secret = env.STREAM_SIGNING_SECRET
  if (!secret) throw streamNotConfigured()
  if (now / 1000 > Number(expiry)) throw streamSignatureInvalid({ sourceId })
  const expected = Buffer.from(hmacHex(sourceId, expiry, secret), 'hex')
  const received = Buffer.from(hmac, 'hex')
  const matches =
    expected.length === received.length && timingSafeEqual(expected, received)
  if (!matches) throw streamSignatureInvalid({ sourceId })
}

/**
 * Mints a signed manifest path for an `episode_source` row.
 *
 * @remarks Used by the episode API (S-C) to emit `playbackUrl`s minted
 * per-request, never stored.
 *
 * @param sourceId - Serial `episode_source.id`
 * @param ttlSeconds - Lifetime of the minted URL; defaults to
 * {@linkcode STREAM_URL_TTL_SECONDS} (one full playback)
 * @returns Origin-relative path `/api/stream/{sourceId}/{expiry}/{hmac}`
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const mintStreamUrl = (
  sourceId: number,
  ttlSeconds = STREAM_URL_TTL_SECONDS
): string => {
  const expiry = Math.floor(Date.now() / 1000) + ttlSeconds
  const sourceIdText = String(sourceId)
  const expiryText = String(expiry)
  return `/api/stream/${sourceIdText}/${expiryText}/${signStreamSource(
    sourceIdText,
    expiryText
  )}`
}

/**
 * Mints a signed VTT subtitle proxy path anchored to an `episode_source` row.
 *
 * @remarks Reuses the `/api/stream/{sourceId}/{expiry}/{hmac}/vtt/{sealedBlob}`
 * contract handled by {@linkcode streamingService.handleStreamRequest} so
 * upstream `.jpeg`-disguised subtitle tracks are fetched with per-host headers
 * and normalized to `text/vtt`.
 *
 * @param sourceId - Serial `episode_source.id` authorizing the proxy lookup
 * @param subtitleSrc - Upstream subtitle URL from `episode_subtitle.src`
 * @param ttlSeconds - Lifetime of the minted URL; defaults to
 * {@linkcode STREAM_URL_TTL_SECONDS}
 * @returns Origin-relative signed VTT path
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const mintSubtitleUrl = (
  sourceId: number,
  subtitleSrc: string,
  ttlSeconds = STREAM_URL_TTL_SECONDS
): string => {
  const expiry = Math.floor(Date.now() / 1000) + ttlSeconds
  const sourceIdText = String(sourceId)
  const expiryText = String(expiry)
  const hmac = signStreamSource(sourceIdText, expiryText)
  const upstream = parseProxyPath(subtitleSrc)
  return `/api/stream/${sourceIdText}/${expiryText}/${hmac}/vtt/${seal(upstream)}`
}
