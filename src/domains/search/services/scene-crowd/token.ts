/**
 * Contribution token sign/verify and IP hashing (S29).
 *
 * @module domains/search/services/scene-crowd/token
 * @remarks
 * Format: `base64url(JSON claims) + "." + base64url(HMAC-SHA256(secret,
 * payload))`. Verification is constant-time and fails closed: any malformed,
 * tampered, expired or wrong-IP token yields `null`.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { TOKEN_TTL_MS } from './constants'
import type { TokenClaims } from './types'

const b64 = (value: Buffer | string) => Buffer.from(value).toString('base64url')

const mac = (secret: string, payload: string) =>
  createHmac('sha256', secret).update(payload).digest()

const safeEqual = (a: Buffer, b: Buffer) =>
  a.length === b.length && timingSafeEqual(a, b)

/** Keyed SHA-256 of the client IP: stable per IP, not reversible without the secret. */
export const hashIp = (ip: string, secret: string): string =>
  mac(secret, `ip:${ip}`).toString('hex')

/** Signs `claims` into a token. */
export const signToken = (claims: TokenClaims, secret: string): string => {
  const payload = b64(JSON.stringify(claims))
  return `${payload}.${b64(mac(secret, payload))}`
}

/** Builds and signs a fresh token for an episode, bound to `ip`. */
export const issueToken = (
  input: { animeId: number; episode: number; sourceId: string; ip: string },
  secret: string,
  now = Date.now()
): { token: string; claims: TokenClaims } => {
  const claims: TokenClaims = {
    a: input.animeId,
    e: input.episode,
    s: input.sourceId,
    ip: hashIp(input.ip, secret),
    exp: now + TOKEN_TTL_MS,
    n: randomBytes(16).toString('base64url'),
  }
  return { token: signToken(claims, secret), claims }
}

const isClaims = (value: unknown): value is TokenClaims => {
  if (typeof value !== 'object' || value === null) return false
  const c = value as Record<string, unknown>
  return (
    Number.isInteger(c.a) &&
    Number.isInteger(c.e) &&
    typeof c.s === 'string' &&
    typeof c.ip === 'string' &&
    typeof c.exp === 'number' &&
    typeof c.n === 'string' &&
    c.n.length > 0
  )
}

/**
 * Verifies signature, shape, expiry and IP binding.
 *
 * @returns The claims, or `null` when anything does not hold
 */
export const verifyToken = (
  token: string,
  secret: string,
  ip: string,
  now = Date.now()
): TokenClaims | null => {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, signature] = parts
  const given = Buffer.from(signature, 'base64url')
  if (!safeEqual(given, mac(secret, payload))) return null
  let claims: unknown
  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return null
  }
  if (!isClaims(claims) || claims.exp <= now) return null
  const expected = Buffer.from(hashIp(ip, secret))
  return safeEqual(Buffer.from(claims.ip), expected) ? claims : null
}
