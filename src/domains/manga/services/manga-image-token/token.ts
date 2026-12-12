/**
 * Signed, expiring token that stands for one upstream page image.
 *
 * @module domains/manga/services/manga-image-token/token
 * @remarks
 * Format: `base64url(JSON{u,h,e}).hex(HMAC-SHA256(payload))` with
 * `STREAM_SIGNING_SECRET`, the same secret as the stream proxy. The upstream
 * URL and the headers it needs (e.g. `Referer`) travel inside the signed
 * payload, so nothing about the provider is stored or exposed in clear. The
 * host is still checked at serve time by the image service.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '@config/env'
import {
  streamNotConfigured,
  streamSignatureInvalid,
} from '../../../streaming/errors'
import { MANGA_IMAGE_TOKEN_TTL_SECONDS } from './constants'

/** What a token stands for. */
export interface MangaImageTarget {
  url: string
  headers?: Record<string, string>
}

const sign = (payload: string, secret: string): string =>
  createHmac('sha256', secret).update(payload).digest('hex')

const requireSecret = (): string => {
  const secret = env.STREAM_SIGNING_SECRET
  if (!secret) throw streamNotConfigured()
  return secret
}

/**
 * Mints a token for an upstream image.
 *
 * @param target - Absolute `http(s)` URL plus the headers the fetch needs
 * @param now - Current epoch ms; injectable for deterministic tests
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 * @throws {DomainError} `SIGNATURE_INVALID` for a non-http(s) URL
 */
export const mintMangaImageToken = (
  target: MangaImageTarget,
  now = Date.now()
): string => {
  const secret = requireSecret()
  if (!/^https?:\/\//i.test(target.url)) throw streamSignatureInvalid()
  const expiry = Math.floor(now / 1000) + MANGA_IMAGE_TOKEN_TTL_SECONDS
  const payload = Buffer.from(
    JSON.stringify({ u: target.url, h: target.headers ?? {}, e: expiry })
  ).toString('base64url')
  return `${payload}.${sign(payload, secret)}`
}

/**
 * Verifies a token and returns what it stands for.
 *
 * @throws {DomainError} `SIGNATURE_INVALID` when malformed, forged or expired
 * @throws {DomainError} `STREAM_NOT_CONFIGURED` when the secret is unset
 */
export const verifyMangaImageToken = (
  token: string,
  now = Date.now()
): MangaImageTarget => {
  const secret = requireSecret()
  const [payload, signature, ...extra] = token.split('.')
  if (!payload || !signature || extra.length > 0) {
    throw streamSignatureInvalid()
  }
  const expected = Buffer.from(sign(payload, secret))
  const received = Buffer.from(signature)
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw streamSignatureInvalid()
  }
  try {
    const { u, h, e } = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { u: unknown; h: unknown; e: unknown }
    if (typeof u !== 'string' || typeof e !== 'number') {
      throw streamSignatureInvalid()
    }
    if (e * 1000 < now) throw streamSignatureInvalid()
    const headers = Object.fromEntries(
      Object.entries(h && typeof h === 'object' ? h : {}).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    )
    return { url: u, headers }
  } catch {
    throw streamSignatureInvalid()
  }
}
