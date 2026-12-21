/**
 * Unit tests for the client failure-report helpers.
 *
 * @module domains/anime/__tests__/components/report-source-failure
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  parseSignedSourceRef,
  reportSourceFailure,
} from '@player/engines/episode/failover/report'

const HMAC = 'ab'.repeat(32)
const ref = { sourceId: '9.sun.sub', expiry: '1700086400', hmac: HMAC }

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('parseSignedSourceRef', () => {
  it('parses a relative manifest URL', () => {
    expect(
      parseSignedSourceRef(`/api/stream/9.sun.sub/1700086400/${HMAC}`)
    ).toEqual(ref)
  })

  it('parses an absolute URL', () => {
    expect(
      parseSignedSourceRef(
        `https://x.test/api/stream/9.sun.sub/1700086400/${HMAC}`
      )
    ).toEqual(ref)
  })

  it('marks the edge-warm mp4 URL as the full variant', () => {
    expect(
      parseSignedSourceRef(`/api/stream/9.sun.sub/1700086400/${HMAC}/full`)
    ).toEqual({ ...ref, variant: 'full' })
  })

  it('keeps proxied sub-requests on the manifest signature', () => {
    expect(
      parseSignedSourceRef(`/api/stream/9.sun.sub/1700086400/${HMAC}/seg/full`)
    ).toEqual(ref)
  })

  it('returns null for non-signed URLs', () => {
    expect(parseSignedSourceRef('https://x.test/video.m3u8')).toBeNull()
    expect(
      parseSignedSourceRef('/api/stream/9.sun.sub/1700086400/short')
    ).toBeNull()
  })
})

describe('reportSourceFailure', () => {
  it('uses sendBeacon with a JSON blob', async () => {
    const sendBeacon = vi.fn().mockReturnValue(true)
    const fetchMock = vi.fn()
    vi.stubGlobal('navigator', { sendBeacon })
    vi.stubGlobal('fetch', fetchMock)

    reportSourceFailure(ref)

    const [url, blob] = sendBeacon.mock.calls[0] as [string, Blob]
    expect(url).toBe('/api/stream/failures')
    expect(blob.type).toBe('application/json')
    expect(JSON.parse(await blob.text())).toEqual(ref)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('falls back to fetch keepalive when sendBeacon is missing or refuses', () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null))
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('navigator', { sendBeacon: vi.fn().mockReturnValue(false) })

    reportSourceFailure(ref)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/stream/failures',
      expect.objectContaining({ method: 'POST', keepalive: true })
    )
  })

  it('never throws', () => {
    vi.stubGlobal('navigator', {
      sendBeacon: () => {
        throw new Error('boom')
      },
    })
    vi.stubGlobal('fetch', () => Promise.reject(new Error('net')))
    expect(() => reportSourceFailure(ref)).not.toThrow()
  })
})
