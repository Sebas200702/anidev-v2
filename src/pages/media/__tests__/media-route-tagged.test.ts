/**
 * URLs that name one stored picture (`v=`) on `/media`.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { get, resetRoute, service, signature } from './support/media-route'

const YEAR = 'public, max-age=31536000, immutable'
const image = { buffer: Buffer.from('x'), mimeType: 'image/webp' }

beforeEach(() => {
  resetRoute()
  signature.mockResolvedValue({ hash: 'h', tags: ['aaa'] })
  service.optimizeMedia.mockResolvedValue(image)
})

describe('GET /media with a picture tag', () => {
  it('keeps the named picture for a year, asking for exactly it', async () => {
    const response = await get('?v=aaa&r=2')
    expect(response.headers.get('Cache-Control')).toBe(YEAR)
    expect(service.optimizeMedia.mock.calls[0][1]).toMatchObject({
      pin: 'aaa',
    })
    const again = await get('?v=aaa', {
      'if-none-match': response.headers.get('ETag') as string,
    })
    expect(again.status).toBe(304)
    expect(again.headers.get('Cache-Control')).toBe(YEAR)
  })

  it('redirects a tag no stored picture has, serving no bytes', async () => {
    const response = await get('?source=anilist&v=gone&w=320')
    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe(
      '/media/anime/1/poster/large?source=anilist&w=320'
    )
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300')
    expect(service.optimizeMedia).not.toHaveBeenCalled()
  })

  it('does not keep a substitute for a year', async () => {
    service.optimizeMedia.mockResolvedValue({ ...image, isFallback: true })
    const response = await get('?v=aaa')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=3600')
    expect(response.headers.get('ETag')).toBeNull()
  })

  it.each([
    ['clearlogo', ''],
    ['clearlogo', '&on=light'],
    ['background', ''],
    ['background', '&on=light'],
  ])('never serves a picked %s slot by tag (%s)', async (mediaType, theme) => {
    service.parsePath.mockReturnValue({
      entityType: 'anime',
      entityId: 1,
      mediaType,
      mediaSize: 'default',
    })
    const response = await get(`?v=aaa${theme}`)
    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe(
      `/media/anime/1/poster/large${theme.replace('&', '?')}`
    )
    expect(service.optimizeMedia).not.toHaveBeenCalled()
  })

  it('redirects when the picture is gone by the time it is read', async () => {
    service.optimizeMedia.mockResolvedValue({
      buffer: Buffer.alloc(0),
      mimeType: '',
      isGone: true,
    })
    const response = await get('?v=aaa')
    expect(response.status).toBe(302)
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300')
  })

  it('reads the rows again before a conditional answer keeps it a year', async () => {
    await get('?v=aaa', { 'if-none-match': '"x"' })
    expect(signature.mock.calls[0][1]).toMatchObject({ isForced: true })
  })

  it('keeps an unknown revision short even when the tag matches', async () => {
    const response = await get('?v=aaa&r=9')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300')
  })
})
