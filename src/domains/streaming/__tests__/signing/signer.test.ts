/**
 * Unit tests for the `/api/stream` HMAC signature scheme.
 *
 * @module domains/streaming/__tests__/signing/signer
 * @remarks
 * HMAC-SHA256 over `sourceId|expiry` with `STREAM_SIGNING_SECRET`. The secret
 * is optional all-or-none (owner decision #2): with no secret configured the
 * signer refuses to operate with the typed `STREAM_NOT_CONFIGURED` error
 * instead of crashing.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/app-error'

const envMock = vi.hoisted(() => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef' as
      | string
      | undefined,
  },
}))
vi.mock('@config/env', () => ({ env: envMock.env }))

const {
  signStreamSource,
  verifyStreamSignature,
  mintStreamUrl,
  mintSubtitleUrl,
} = await import('../../signing')
const { unseal } = await import('../../crypto')

/** Catches a sync throw and returns its stable error code ('DID_NOT_THROW' when none). */
const thrownCode = (fn: () => void): string => {
  try {
    fn()
  } catch (error) {
    return (error as { code?: string }).code ?? 'NO_CODE'
  }
  return 'DID_NOT_THROW'
}

const NOW = 1_700_000_000_000
const EXPIRY = '1700086400' // NOW/1000 + 86400

beforeEach(() => {
  envMock.env.STREAM_SIGNING_SECRET =
    'test-stream-signing-secret-0123456789abcdef'
})

describe('signStreamSource / verifyStreamSignature', () => {
  it('produces a deterministic 64-char hex HMAC over sourceId|expiry', () => {
    const hmac = signStreamSource('42', EXPIRY)
    expect(hmac).toMatch(/^[0-9a-f]{64}$/)
    expect(signStreamSource('42', EXPIRY)).toBe(hmac)
    expect(signStreamSource('43', EXPIRY)).not.toBe(hmac)
  })

  it('accepts a signature that matches sourceId and expiry', () => {
    const hmac = signStreamSource('42', EXPIRY)
    expect(() => verifyStreamSignature('42', EXPIRY, hmac, NOW)).not.toThrow()
  })

  it('rejects a tampered signature with the typed 401 error', () => {
    const hmac = signStreamSource('42', EXPIRY)
    const tampered = hmac.slice(0, -1) + (hmac.endsWith('0') ? '1' : '0')
    expect(() => verifyStreamSignature('42', EXPIRY, tampered, NOW)).toThrow(
      DomainError
    )
    expect(
      thrownCode(() => verifyStreamSignature('42', EXPIRY, tampered, NOW))
    ).toBe('SIGNATURE_INVALID')
  })

  it('rejects a signature minted for a different sourceId', () => {
    const hmac = signStreamSource('43', EXPIRY)
    expect(
      thrownCode(() => verifyStreamSignature('42', EXPIRY, hmac, NOW))
    ).toBe('SIGNATURE_INVALID')
  })

  it('rejects an expired signature as invalid (same 401 posture)', () => {
    const hmac = signStreamSource('42', EXPIRY)
    const afterExpiry = (NOW / 1000 + 86_401) * 1000
    expect(
      thrownCode(() => verifyStreamSignature('42', EXPIRY, hmac, afterExpiry))
    ).toBe('SIGNATURE_INVALID')
  })

  it('accepts a signature at the exact expiry second boundary', () => {
    const hmac = signStreamSource('42', EXPIRY)
    const atExpiry = Number(EXPIRY) * 1000
    expect(() =>
      verifyStreamSignature('42', EXPIRY, hmac, atExpiry)
    ).not.toThrow()
  })
})

describe('mintStreamUrl (S-C consumer contract)', () => {
  it('mints a signed manifest path with the default TTL', () => {
    const url = mintStreamUrl('42.sun.sub', 3_600)
    const [sourceId, expiry, hmac] = url.split('/api/stream/')[1].split('/')
    expect(sourceId).toBe('42.sun.sub')
    expect(Number(expiry)).toBeGreaterThan(NOW / 1000)
    expect(() =>
      verifyStreamSignature(sourceId, expiry, hmac, NOW)
    ).not.toThrow()
  })

  it('mints a signed vtt subtitle path whose blob unseals to the upstream URL', () => {
    const subtitleSrc = 'https://echomeadow.glowmoon.top/a/track-en.jpeg'
    const url = mintSubtitleUrl('42.sun.sub', subtitleSrc, 3_600)
    const [sourceId, expiry, hmac, kind, blob] = url
      .split('/api/stream/')[1]
      .split('/')
    expect(sourceId).toBe('42.sun.sub')
    expect(kind).toBe('vtt')
    expect(unseal(blob)).toBe(subtitleSrc)
    expect(() =>
      verifyStreamSignature(sourceId, expiry, hmac, NOW)
    ).not.toThrow()
  })

  it('refuses to mint a subtitle path when the secret is unset', () => {
    envMock.env.STREAM_SIGNING_SECRET = undefined
    expect(
      thrownCode(() =>
        mintSubtitleUrl(
          '42.sun.sub',
          'https://echomeadow.glowmoon.top/a/track-en.jpeg'
        )
      )
    ).toBe('STREAM_NOT_CONFIGURED')
  })
})

describe('optional secret (all-or-none posture)', () => {
  it('refuses to sign with the typed not-configured error when the secret is unset', () => {
    envMock.env.STREAM_SIGNING_SECRET = undefined
    expect(thrownCode(() => signStreamSource('42', EXPIRY))).toBe(
      'STREAM_NOT_CONFIGURED'
    )
    expect(() => verifyStreamSignature('42', EXPIRY, 'a'.repeat(64))).toThrow(
      DomainError
    )
    expect(
      thrownCode(() => verifyStreamSignature('42', EXPIRY, 'a'.repeat(64)))
    ).toBe('STREAM_NOT_CONFIGURED')
  })
})
