/**
 * Unit tests for the per-host referer/origin map and allow-list (SSRF guard).
 *
 * @module domains/streaming/__tests__/hosts/policy
 * @remarks
 * The map is the allow-list: a host without an entry is rejected with a typed
 * domain error BEFORE any network call. `miruro.tv` must never be sent to —
 * the live proxy rejects it with a 500 (scraper T5), and fetching the source
 * site itself is out of scope for the playback proxy.
 */
import { describe, expect, it } from 'vitest'
import { DomainError } from '@shared/errors/app-error'

const { getUpstreamHeaders, assertUpstreamHostAllowed, mergeRowHeaders } =
  await import('../../hosts')

describe('getUpstreamHeaders (allow-list)', () => {
  it('maps the measured provider stream host to strm.cx referer and origin', () => {
    expect(getUpstreamHeaders('echomeadow.glowmoon.top')).toEqual({
      Referer: 'https://strm.cx/',
      Origin: 'https://strm.cx/',
    })
  })

  it('maps both keeply proxies to the strm.cx referer', () => {
    expect(getUpstreamHeaders('s1.keeply.top')).toEqual({
      Referer: 'https://strm.cx/',
    })
    expect(getUpstreamHeaders('s2.keeply.top')).toEqual({
      Referer: 'https://strm.cx/',
    })
  })

  it('accepts ultracloud.cc as an upstream host (referer accepted by the proxy)', () => {
    expect(getUpstreamHeaders('ultracloud.cc')).toEqual({
      Referer: 'https://strm.cx/',
    })
  })

  it('rejects miruro.tv — the source site is never fetched', () => {
    expect(getUpstreamHeaders('miruro.tv')).toBeUndefined()
  })

  it('rejects unknown hosts and internal addresses', () => {
    expect(getUpstreamHeaders('evil.example')).toBeUndefined()
    expect(getUpstreamHeaders('169.254.169.254')).toBeUndefined()
    expect(getUpstreamHeaders('localhost')).toBeUndefined()
  })

  it('matches hosts case-insensitively and ignores the port', () => {
    expect(getUpstreamHeaders('ECHOMEADOW.GLOWMOON.TOP')).toBeDefined()
    expect(getUpstreamHeaders('s1.keeply.top:443')).toBeDefined()
  })
})

describe('assertUpstreamHostAllowed', () => {
  it('returns the mapped headers for an allowed host', () => {
    expect(assertUpstreamHostAllowed('echomeadow.glowmoon.top')).toEqual({
      Referer: 'https://strm.cx/',
      Origin: 'https://strm.cx/',
    })
  })

  it('throws a typed DomainError before any network call for unmapped hosts', () => {
    let thrown: unknown
    try {
      assertUpstreamHostAllowed('miruro.tv')
    } catch (error) {
      thrown = error
    }
    expect(thrown).toBeInstanceOf(DomainError)
    expect((thrown as DomainError).code).toBe('STREAM_HOST_NOT_ALLOWED')
    expect((thrown as DomainError).details).toEqual({ host: 'miruro.tv' })
  })
})

describe('mergeRowHeaders (jsonb over defaults)', () => {
  const base = { Referer: 'https://strm.cx/', Origin: 'https://strm.cx/' }

  it('row headers override the per-host defaults', () => {
    expect(
      mergeRowHeaders(base, { Referer: 'https://ultracloud.cc/' })
    ).toEqual({
      Referer: 'https://ultracloud.cc/',
      Origin: 'https://strm.cx/',
    })
  })

  it('keeps the defaults untouched when the row has no headers', () => {
    expect(mergeRowHeaders(base, null)).toEqual(base)
    expect(mergeRowHeaders(base, undefined)).toEqual(base)
  })

  it('drops header names outside the safe set (no Cookie/Host injection)', () => {
    expect(
      mergeRowHeaders(base, {
        Cookie: 'session=stolen',
        Host: 'evil.example',
        Referer: 'https://ultracloud.cc/',
      })
    ).toEqual({ Referer: 'https://ultracloud.cc/', Origin: 'https://strm.cx/' })
  })

  it('drops non-string values and matches names case-insensitively', () => {
    expect(
      mergeRowHeaders(base, {
        referer: 'https://ultracloud.cc/',
        Origin: 42,
      })
    ).toEqual({ Referer: 'https://ultracloud.cc/', Origin: 'https://strm.cx/' })
  })
})
