/**
 * Signed `full` variant of a progressive (mp4) stream URL.
 *
 * @module domains/streaming/services/streaming/full-variant
 * @remarks
 * `/api/stream/{sourceId}/{expiry}/{hmac}/full` answers the whole object so
 * the CDN can cache it. Its signature is the existing HMAC over
 * `sourceId|{expiry}|full`, which binds the variant: a direct URL's HMAC
 * (`sourceId|expiry`) never validates as `full`, and the reverse. Its expiry
 * is aligned to 7-day windows so the cache key stays stable.
 */
import { timingSafeEqual } from 'node:crypto'
import { streamSignatureInvalid } from '@streaming/errors'
import { signStreamSource } from '@streaming/signing'
import {
  FULL_VARIANT_MIN_TTL_SECONDS,
  FULL_VARIANT_SEGMENT,
  FULL_VARIANT_WINDOW_SECONDS,
} from './constants'

/** A minted `full` URL with the expiry that keys its cache entry. */
export interface MintedFullUrl {
  /** Origin-relative signed path. */
  path: string
  /** Unix-seconds expiry, as it appears in the URL. */
  expiry: string
}

const signFull = (sourceId: string, expiry: string): string =>
  signStreamSource(sourceId, `${expiry}|${FULL_VARIANT_SEGMENT}`)

/**
 * Computes the 7-day aligned expiry of a `full` URL minted now.
 *
 * @param nowMs - Current epoch ms; injectable for tests
 */
export const fullVariantExpiry = (nowMs = Date.now()): number =>
  Math.ceil(
    (Math.floor(nowMs / 1000) + FULL_VARIANT_MIN_TTL_SECONDS) /
      FULL_VARIANT_WINDOW_SECONDS
  ) * FULL_VARIANT_WINDOW_SECONDS

/**
 * Mints the signed `full` path of a source.
 *
 * @param sourceId - Source ref
 * @param nowMs - Current epoch ms; injectable for tests
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const mintFullStreamUrl = (
  sourceId: string,
  nowMs = Date.now()
): MintedFullUrl => {
  const expiry = String(fullVariantExpiry(nowMs))
  return {
    expiry,
    path: `/api/stream/${sourceId}/${expiry}/${signFull(sourceId, expiry)}/${FULL_VARIANT_SEGMENT}`,
  }
}

/**
 * Verifies a `full` signature and its expiry (constant-time compare).
 *
 * @throws {DomainError} `SIGNATURE_INVALID` on mismatch (a direct URL's HMAC
 * included) or an expired URL
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const verifyFullStreamSignature = (
  sourceId: string,
  expiry: string,
  hmac: string,
  now = Date.now()
): void => {
  const expected = Buffer.from(signFull(sourceId, expiry), 'hex')
  const received = Buffer.from(hmac, 'hex')
  const matches =
    expected.length === received.length && timingSafeEqual(expected, received)
  if (now / 1000 > Number(expiry) || !matches) {
    throw streamSignatureInvalid({ sourceId })
  }
}
