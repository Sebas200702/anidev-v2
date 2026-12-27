import { beforeEach, describe, expect, it, vi } from 'vitest'

const purge = vi.hoisted(() => vi.fn())
const clear = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'https://anidev.test/' },
}))
vi.mock('@lib/cloudflare/purge', () => ({ purgeUrls: purge }))
vi.mock('@news/cache/news', () => ({ clearNewsArticle: clear }))

const { afterPublicChange } = await import('@news/services/review/after-change')

describe('afterPublicChange', () => {
  beforeEach(() => vi.clearAllMocks())

  it('clears Dragonfly, then purges exactly the affected URLs', async () => {
    const order: string[] = []
    clear.mockImplementation(async () => order.push('clear'))
    purge.mockImplementation(async () => {
      order.push('purge')
      return 'purged'
    })
    expect(await afterPublicChange({ id: 7, slug: 'a-title' })).toBe('purged')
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
