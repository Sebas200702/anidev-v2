/**
 * Tests for the contribution token (S29).
 *
 * @module domains/search/__tests__/services/scene-crowd-token
 */
import { describe, expect, it } from 'vitest'
import {
  hashIp,
  issueToken,
  signToken,
  verifyToken,
} from '@search/services/scene-crowd/token'

const SECRET = 's'.repeat(32)
const IP = '203.0.113.7'
const NOW = 1_800_000_000_000
const input = { animeId: 1, episode: 2, sourceId: 'src', ip: IP }

describe('scene crowd token', () => {
  it('round-trips claims and never carries the raw IP', () => {
    const { token, claims } = issueToken(input, SECRET, NOW)
    expect(token).not.toContain(IP)
    expect(
      Buffer.from(token.split('.')[0], 'base64url').toString()
    ).not.toContain(IP)
    expect(claims.ip).toBe(hashIp(IP, SECRET))
    expect(claims.exp).toBe(NOW + 6 * 60 * 60 * 1000)
    expect(verifyToken(token, SECRET, IP, NOW)).toEqual(claims)
  })

  it('uses a fresh nonce per token', () => {
    const a = issueToken(input, SECRET, NOW).claims.n
    const b = issueToken(input, SECRET, NOW).claims.n
    expect(a).not.toBe(b)
  })

  it('rejects an expired token', () => {
    const { token, claims } = issueToken(input, SECRET, NOW)
    expect(verifyToken(token, SECRET, IP, claims.exp)).toBeNull()
    expect(verifyToken(token, SECRET, IP, claims.exp - 1)).not.toBeNull()
  })

  it('rejects a tampered payload or signature', () => {
    const { token, claims } = issueToken(input, SECRET, NOW)
    const [payload, signature] = token.split('.')
    const forged = Buffer.from(JSON.stringify({ ...claims, a: 999 })).toString(
      'base64url'
    )
    expect(verifyToken(`${forged}.${signature}`, SECRET, IP, NOW)).toBeNull()
    expect(verifyToken(`${payload}.${signature}x`, SECRET, IP, NOW)).toBeNull()
    expect(verifyToken(`${payload}.`, SECRET, IP, NOW)).toBeNull()
  })

  it('rejects another secret and another IP', () => {
    const { token } = issueToken(input, SECRET, NOW)
    expect(verifyToken(token, 'x'.repeat(32), IP, NOW)).toBeNull()
    expect(verifyToken(token, SECRET, '198.51.100.1', NOW)).toBeNull()
  })

  it('rejects malformed tokens', () => {
    for (const bad of ['', 'abc', 'a.b.c', '.', 'e30.e30']) {
      expect(verifyToken(bad, SECRET, IP, NOW)).toBeNull()
    }
  })

  it('rejects a correctly signed payload with the wrong shape', () => {
    const token = signToken({ a: 1 } as never, SECRET)
    expect(verifyToken(token, SECRET, IP, NOW)).toBeNull()
  })
})
