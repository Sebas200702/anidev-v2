import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    MIRURO_SEAL_KEY: 'a54d389c18527d9fd3e7f0643e27edbe',
  },
}))

import { DomainError } from '@shared/errors/app-error'
import { seal } from '@streaming/crypto'
import {
  resolveDirectUrl,
  resolveProviderStrategy,
  resolveSealedUrl,
} from '@streaming/providers'

describe('streaming provider strategy map', () => {
  it('routes miruro providers (sun, bee, hop, knob, miruro-*) to miruro-sealed', () => {
    const sealed = seal('https://echomeadow.glowmoon.top/hls/index.m3u8')
    for (const provider of [
      'sun',
      'bee',
      'hop',
      'knob',
      'miruro',
      'miruro-v2',
    ]) {
      const strategy = resolveProviderStrategy(provider, sealed)
      expect(strategy.name).toBe('miruro-sealed')
      expect(strategy.usesKeeplyProxy).toBe(true)
      expect(strategy.resolveSourceUrl(sealed)).toBe(
        'https://echomeadow.glowmoon.top/hls/index.m3u8'
      )
    }
  })

  it('routes jkanime, direct provider, and unknown http(s) providers to direct-url without keeply', () => {
    const directUrl = 'https://cdn.example.com/ep1/master.m3u8'
    const directStrategy = resolveProviderStrategy('direct', directUrl)
    expect(directStrategy.name).toBe('direct-url')
    expect(directStrategy.usesKeeplyProxy).toBe(false)
    expect(directStrategy.resolveSourceUrl(directUrl)).toBe(directUrl)

    const jkanimeUrl = 'https://nika.playmudos.com/stream/ep1/master.m3u8'
    const jkanimeStrategy = resolveProviderStrategy('jkanime', jkanimeUrl)
    expect(jkanimeStrategy.name).toBe('direct-url')
    expect(jkanimeStrategy.usesKeeplyProxy).toBe(false)
    expect(jkanimeStrategy.resolveSourceUrl(jkanimeUrl)).toBe(jkanimeUrl)

    const futureProvider = resolveProviderStrategy('aniwatch', directUrl)
    expect(futureProvider.name).toBe('direct-url')
    expect(futureProvider.usesKeeplyProxy).toBe(false)
    expect(futureProvider.resolveSourceUrl(directUrl)).toBe(directUrl)
  })

  it('defaults to miruro-sealed when provider is omitted', () => {
    const sealed = seal('https://strm.cx/')
    const strategy = resolveProviderStrategy(undefined, sealed)
    expect(strategy.name).toBe('miruro-sealed')
    expect(strategy.resolveSourceUrl(sealed)).toBe('https://strm.cx/')
  })

  it('rejects non-http(s) URLs in both sealed and direct resolvers', () => {
    const badSealed = seal('file:///etc/passwd')
    expect(() => resolveSealedUrl(badSealed)).toThrow(DomainError)
    expect(() => resolveDirectUrl('javascript:alert(1)')).toThrow(DomainError)
    expect(() => resolveDirectUrl('not-a-url')).toThrow(DomainError)
  })
})

describe('tatakai provider strategy', () => {
  it('registers tatakai as direct-url even for a non-http(s) src token (exact registration, not the http fallback)', () => {
    const strategy = resolveProviderStrategy('tatakai', 'opaque-non-http-token')
    expect(strategy.name).toBe('direct-url')
    expect(strategy.usesKeeplyProxy).toBe(false)
  })

  it('passes tatakai http(s) src through unchanged', () => {
    const src = 'https://cdn.tatakai.me/hls/ep1/index.m3u8'
    const strategy = resolveProviderStrategy('tatakai', src)
    expect(strategy.name).toBe('direct-url')
    expect(strategy.usesKeeplyProxy).toBe(false)
    expect(strategy.resolveSourceUrl(src)).toBe(src)
  })

  it('normalizes tatakai provider casing and whitespace like existing providers', () => {
    const src = 'https://cdn.example.com/hls/ep1/master.m3u8'
    const strategy = resolveProviderStrategy('  Tatakai  ', src)
    expect(strategy.name).toBe('direct-url')
    expect(strategy.resolveSourceUrl(src)).toBe(src)
  })

  it('rejects non-http(s) tatakai src with STREAM_SOURCE_INVALID', () => {
    const strategy = resolveProviderStrategy('tatakai', 'file:///etc/passwd')
    try {
      strategy.resolveSourceUrl('javascript:alert(1)')
      expect.unreachable('resolveSourceUrl should have thrown')
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError)
      expect((error as DomainError).code).toBe('STREAM_SOURCE_INVALID')
    }
  })
})
