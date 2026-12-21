/**
 * Unit tests for storyboard URL minting.
 *
 * @module domains/streaming/__tests__/signing/storyboard
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
    STREAM_SIGNING_SECRET: 'test-stream-signing-secret-0123456789abcdef',
  },
}))

const { mintStoryboardUrl, verifyStreamSignature } = await import(
  '@streaming/signing'
)
const { parseStreamPath } = await import('@streaming/services/streaming')
const { unseal } = await import('@streaming/crypto')

const VTT = 'https://echomeadow.glowmoon.top/a/abc.jpeg'

describe('mintStoryboardUrl', () => {
  it('mints a signed same-origin sb path whose blob seals the provider VTT', () => {
    const url = mintStoryboardUrl('9.sun.sub', VTT)
    expect(url).toMatch(
      /^\/api\/stream\/9\.sun\.sub\/\d+\/[0-9a-f]{64}\/sb\/[A-Za-z0-9_-]+$/
    )
    expect(url).not.toContain('glowmoon')
    const parts = parseStreamPath(url.slice('/api/stream/'.length))
    expect(parts.kind).toBe('sb')
    expect(unseal(parts.blob ?? '')).toBe(VTT)
    expect(() =>
      verifyStreamSignature(parts.sourceId, parts.expiry, parts.hmac)
    ).not.toThrow()
  })

  it('accepts the sp kind in sub-request paths', () => {
    const sprite = mintStoryboardUrl('9.sun.sub', VTT).replace('/sb/', '/sp/')
    expect(parseStreamPath(sprite.slice('/api/stream/'.length)).kind).toBe('sp')
  })
})
