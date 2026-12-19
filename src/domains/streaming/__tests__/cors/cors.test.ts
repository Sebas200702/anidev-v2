/**
 * Tests for the CORS headers of `/api/stream/*` (Cast receiver reads).
 *
 * @module domains/streaming/__tests__/cors/cors
 */
import { describe, expect, it } from 'vitest'
import { createStreamPreflightResponse, withStreamCors } from '@streaming/cors'

describe('withStreamCors', () => {
  it('opens reads to any origin without credentials', () => {
    const res = withStreamCors(new Response('x', { status: 206 }))
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
    expect(res.headers.get('access-control-allow-credentials')).toBeNull()
  })

  it('exposes the range metadata the receiver needs', () => {
    const res = withStreamCors(new Response('x'))
    const exposed = res.headers.get('access-control-expose-headers') ?? ''
    for (const name of ['Content-Range', 'Content-Length', 'Accept-Ranges'])
      expect(exposed).toContain(name)
  })

  it('keeps status, body and the original headers', async () => {
    const res = withStreamCors(
      new Response('segment', {
        status: 206,
        headers: {
          'Content-Type': 'video/mp2t',
          'Content-Range': 'bytes 0-6/7',
        },
      })
    )
    expect(res.status).toBe(206)
    expect(res.headers.get('content-type')).toBe('video/mp2t')
    expect(res.headers.get('content-range')).toBe('bytes 0-6/7')
    expect(await res.text()).toBe('segment')
  })

  it('varies nothing: the signed URL is the capability', () => {
    expect(withStreamCors(new Response()).headers.get('vary')).toBeNull()
  })
})

describe('createStreamPreflightResponse', () => {
  it('answers 204 allowing GET and Range', () => {
    const res = createStreamPreflightResponse()
    expect(res.status).toBe(204)
    expect(res.headers.get('access-control-allow-origin')).toBe('*')
    expect(res.headers.get('access-control-allow-methods')).toBe(
      'GET, HEAD, OPTIONS'
    )
    expect(res.headers.get('access-control-allow-headers')).toBe('Range')
    expect(res.headers.get('access-control-max-age')).toBe('86400')
  })
})
