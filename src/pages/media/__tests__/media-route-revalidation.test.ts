/**
 * Conditional requests and lifetimes of optimized pictures on `/media`.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  get,
  redis,
  resetRoute,
  service,
  signature,
} from './support/media-route'

const LONG =
  'public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800'

beforeEach(() => {
  resetRoute()
  signature.mockResolvedValue({ hash: 'src1', tags: [] })
  service.optimizeMedia.mockResolvedValue({
    buffer: Buffer.from('x'),
    mimeType: 'image/webp',
  })
})

describe('GET /media revalidation', () => {
  it('tags the picture and keeps it for a bounded time', async () => {
    const response = await get('?r=2')
    expect(response.headers.get('ETag')).toMatch(/^"/)
    expect(response.headers.get('Cache-Control')).toBe(LONG)
  })

  it('answers 304 without fetching, transforming or charging', async () => {
    const etag = (await get()).headers.get('ETag') as string
    service.optimizeMedia.mockClear()
    redis.eval.mockClear()
    const response = await get('', { 'if-none-match': `W/${etag}` })
    expect(response.status).toBe(304)
    expect(response.headers.get('ETag')).toBe(etag)
    expect(response.headers.get('Cache-Control')).toBe(LONG)
    expect(service.optimizeMedia).not.toHaveBeenCalled()
    expect(redis.eval).not.toHaveBeenCalled()
  })

  it('changes the tag when the picture or the transform changes', async () => {
    const etag = (await get()).headers.get('ETag') as string
    expect((await get('?w=320')).headers.get('ETag')).not.toBe(etag)
    signature.mockResolvedValue({ hash: 'src2', tags: [] })
    const response = await get('', { 'if-none-match': etag })
    expect(response.status).toBe(200)
  })

  it.each([
    { isPlaceholder: true },
    { isDegraded: true },
    { isFallback: true },
  ])('does not tag a stand-in (%o)', async (flags) => {
    service.optimizeMedia.mockResolvedValue({
      buffer: Buffer.from('x'),
      mimeType: 'image/webp',
      ...flags,
    })
    expect((await get()).headers.get('ETag')).toBeNull()
  })

  it('keeps an unknown revision short lived, on 200 and 304', async () => {
    const response = await get('?r=777')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300')
    const again = await get('?r=778', {
      'if-none-match': response.headers.get('ETag') as string,
    })
    expect(again.status).toBe(304)
    expect(again.headers.get('Cache-Control')).toBe('public, max-age=300')
  })
})
