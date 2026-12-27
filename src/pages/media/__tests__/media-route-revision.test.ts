/**
 * URLs that carry the entity's picture revision (`e=`) on `/media`.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { get, resetRoute, service, signature } from './support/media-route'

const confirm = vi.hoisted(() => vi.fn())
vi.mock('@media/services/entity-revisions', () => ({
  confirmEntityRevision: confirm,
}))

const YEAR = 'public, max-age=31536000, immutable'
const LONG =
  'public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800'
const image = { buffer: Buffer.from('x'), mimeType: 'image/webp' }

beforeEach(() => {
  resetRoute()
  signature.mockResolvedValue({ hash: 'h', tags: [], revision: 71 })
  service.optimizeMedia.mockResolvedValue(image)
  confirm.mockResolvedValue(true)
})

describe('GET /media with an entity revision', () => {
  it('keeps the current one a year, also on 304', async () => {
    const response = await get('?r=2&e=1z')
    expect(response.headers.get('Cache-Control')).toBe(YEAR)
    expect(confirm.mock.calls[0].slice(0, 3)).toEqual(['anime', 1, 71])
    const again = await get('?r=2&e=1z', {
      'if-none-match': response.headers.get('ETag') as string,
    })
    expect(again.status).toBe(304)
    expect(again.headers.get('Cache-Control')).toBe(YEAR)
  })

  it('confirms the revision before signing the pictures', async () => {
    await get('?r=2&e=1')
    expect(confirm.mock.invocationCallOrder[0]).toBeLessThan(
      signature.mock.invocationCallOrder[0]
    )
  })

  it.each(['?r=2&e=1', '?r=2', '?r=9&e=1'])(
    'stays short when %s is not current',
    async (query) => {
      confirm.mockResolvedValue(false)
      const response = await get(query)
      expect(response.headers.get('Cache-Control')).not.toBe(YEAR)
    }
  )

  it('keeps the usual lifetime without a revision', async () => {
    expect((await get('?r=2')).headers.get('Cache-Control')).toBe(LONG)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('never keeps a stand-in for a year', async () => {
    service.optimizeMedia.mockResolvedValue({ ...image, isFallback: true })
    const response = await get('?r=2&e=1')
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=3600')
  })

  it('never keeps a year bytes read before that revision', async () => {
    signature.mockResolvedValue({ hash: 'h', tags: [], revision: 70 })
    const response = await get('?r=2&e=1z')
    expect(response.headers.get('Cache-Control')).toBe(LONG)
  })

  it.each(['01', '1Z', '1z ', '1z.5'])(
    'keeps only the canonical spelling a year, not %j',
    async (spelling) => {
      const response = await get(`?r=2&e=${encodeURIComponent(spelling)}`)
      expect(response.headers.get('Cache-Control')).not.toBe(YEAR)
    }
  )
})
