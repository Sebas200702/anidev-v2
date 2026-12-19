/**
 * Unit tests for the signed `full` mp4 variant.
 *
 * @module domains/streaming/__tests__/services/full-variant
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))

const { mintFullStreamUrl, verifyFullStreamSignature, fullVariantExpiry } =
  await import('@streaming/services/streaming/full-variant')
const { signStreamSource, verifyStreamSignature } = await import(
  '@streaming/signing'
)

const NOW = 1_700_000_000_000

const codeOf = (fn: () => void): string => {
  try {
    fn()
  } catch (error) {
    return (error as { code?: string }).code ?? 'NO_CODE'
  }
  return 'DID_NOT_THROW'
}

describe('mintFullStreamUrl', () => {
  it('mints /api/stream/{id}/{expiry}/{hmac}/full that verifies as full', () => {
    const { path, expiry } = mintFullStreamUrl('9.sun.sub', NOW)
    const [, , , id, exp, hmac, variant] = path.split('/')
    expect(id).toBe('9.sun.sub')
    expect(exp).toBe(expiry)
    expect(variant).toBe('full')
    expect(() => verifyFullStreamSignature(id, exp, hmac, NOW)).not.toThrow()
  })

  it('aligns the expiry to 7-day windows, stable within one window', () => {
    const a = fullVariantExpiry(NOW)
    expect(a % 604_800).toBe(0)
    expect(fullVariantExpiry(NOW + 60_000)).toBe(a)
    expect(a - NOW / 1000).toBeGreaterThanOrEqual(86_400)
  })
})

describe('variant binding', () => {
  it('rejects a direct URL hmac as full', () => {
    const { expiry } = mintFullStreamUrl('9.sun.sub', NOW)
    const directHmac = signStreamSource('9.sun.sub', expiry)
    expect(
      codeOf(() =>
        verifyFullStreamSignature('9.sun.sub', expiry, directHmac, NOW)
      )
    ).toBe('SIGNATURE_INVALID')
  })

  it('rejects a full hmac as a direct signature', () => {
    const { path, expiry } = mintFullStreamUrl('9.sun.sub', NOW)
    const fullHmac = path.split('/')[5]
    expect(
      codeOf(() => verifyStreamSignature('9.sun.sub', expiry, fullHmac, NOW))
    ).toBe('SIGNATURE_INVALID')
  })

  it('rejects an expired full URL', () => {
    const { path, expiry } = mintFullStreamUrl('9.sun.sub', NOW)
    const hmac = path.split('/')[5]
    expect(
      codeOf(() =>
        verifyFullStreamSignature(
          '9.sun.sub',
          expiry,
          hmac,
          (Number(expiry) + 1) * 1000
        )
      )
    ).toBe('SIGNATURE_INVALID')
  })
})
