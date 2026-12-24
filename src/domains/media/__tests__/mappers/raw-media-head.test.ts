/**
 * HEAD answer of the raw media proxy.
 *
 * @module domains/media/__tests__/mappers/raw-media-head
 */
import {
  toRawMediaHeadResponse,
  toRawMediaResponse,
} from '@media/mappers/raw-media-response'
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

  it('tells the browser not to store what is not to be kept', () => {
    const media = {
      stream: new ReadableStream<Uint8Array>(),
      mimeType: 'video/webm',
      status: 206,
      contentRange: 'bytes 0-1/9',
      contentLength: '2',
      src: 'https://cdn.example/a.webm',
    }
    const header = (response: Response) => response.headers.get('cache-control')
    expect(header(toRawMediaResponse(media, false))).toBe('private, no-store')
    expect(header(toRawMediaResponse(media))).toContain('public')
  })
})
