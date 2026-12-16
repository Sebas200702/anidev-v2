/**
 * HEAD answer of the raw media proxy.
 *
 * @module domains/media/__tests__/mappers/raw-media-head
 */
import { toRawMediaHeadResponse } from '@media/mappers/raw-media-response'
import { describe, expect, it } from 'vitest'

describe('toRawMediaHeadResponse', () => {
  it('reports the full length and range support without a body', () => {
    const response = toRawMediaHeadResponse({
      stream: new ReadableStream(),
      mimeType: 'video/mp4',
      status: 206,
      contentRange: 'bytes 0-0/41177481',
      contentLength: '1',
      src: 'https://cdn.example/clip.mp4',
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-length')).toBe('41177481')
    expect(response.headers.get('accept-ranges')).toBe('bytes')
    expect(response.headers.get('content-type')).toBe('video/mp4')
    expect(response.body).toBeNull()
  })
})
