import { beforeEach, describe, expect, it, vi } from 'vitest'

const purge = vi.hoisted(() => vi.fn())
const clear = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'https://anidev.test/' },
}))
vi.mock('@lib/cloudflare/purge', () => ({ purgeUrls: purge }))
vi.mock('@news/cache/news', () => ({ clearNewsArticle: clear }))

const { newsPublicChange } = await import('@news/services/public-change')

describe('newsPublicChange', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clear.mockResolvedValue(true)
  })

  it('reports failed when Dragonfly was not cleared', async () => {
    clear.mockResolvedValue(false)
    purge.mockResolvedValue('purged')
    expect(await newsPublicChange({ id: 7, slug: 'a-title' })).toBe('failed')
    expect(purge).toHaveBeenCalled()
  })

  it('clears Dragonfly, then purges exactly the affected URLs', async () => {
    const order: string[] = []
    clear.mockImplementation(async () => order.push('clear') > 0)
    purge.mockImplementation(async () => {
      order.push('purge')
      return 'purged'
    })
    expect(await newsPublicChange({ id: 7, slug: 'a-title' })).toBe('purged')
    expect(order).toEqual(['clear', 'purge'])
    expect(clear).toHaveBeenCalledWith(7)
    const tabs = [
      'announcements',
      'trailers',
      'dates',
      'staff',
      'music',
      'manga',
      'industry',
    ]
    expect(purge).toHaveBeenCalledWith([
      'https://anidev.test/news/7/a-title',
      'https://anidev.test/news',
      ...tabs.map((tab) => `https://anidev.test/news?tab=${tab}`),
      'https://anidev.test/',
    ])
  })
})
