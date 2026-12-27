/**
 * `fallback=none`: no placeholder for slots that draw their own.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { get, resetRoute, service, signature } from './support/media-route'

const image = { buffer: Buffer.from('x'), mimeType: 'image/webp' }

beforeEach(() => {
  resetRoute()
  signature.mockResolvedValue({ hash: 'h', tags: [] })
})

describe('GET /media?fallback=none', () => {
  it('is a 404 without a picture, kept briefly', async () => {
    service.optimizeMedia.mockResolvedValue({ ...image, isPlaceholder: true })
    const response = await get('?fallback=none&w=240')
    expect(response.status).toBe(404)
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300')
  })

  it('still serves a real picture, and the placeholder without it', async () => {
    service.optimizeMedia.mockResolvedValue(image)
    expect((await get('?fallback=none')).status).toBe(200)
    service.optimizeMedia.mockResolvedValue({ ...image, isPlaceholder: true })
    expect((await get()).status).toBe(200)
  })
})
