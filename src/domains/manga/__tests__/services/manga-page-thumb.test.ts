/**
 * Page thumbnail resolver for the continue list.
 *
 * @module domains/manga/__tests__/services/manga-page-thumb
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const getPages = vi.hoisted(() => vi.fn())
vi.mock('@manga/services/manga-pages', () => ({
  mangaPagesService: { getPages },
}))

import { mangaPageThumbService } from '@manga/services/manga-page-thumb'

const COVER = '/media/manga/13/cover/large'
const pages = [
  { index: 0, url: '/api/manga/image/aaaaaaaaaa.sig' },
  { index: 1, url: '/api/manga/image/bbbbbbbbbb.sig' },
]

beforeEach(() => vi.clearAllMocks())

describe('mangaPageThumbService.resolve', () => {
  it('signs the saved page at the light size', async () => {
    getPages.mockResolvedValue({ provider: 'mangadex', pages })
    await expect(
      mangaPageThumbService.resolve(13, { kind: 'stored', id: 5 }, 1)
    ).resolves.toBe('/api/manga/image/bbbbbbbbbb.sig?size=light')
    expect(getPages).toHaveBeenCalledWith(13, 5)
  })

  it('falls back to the cover when the page is not in the list', async () => {
    getPages.mockResolvedValue({ provider: 'mangadex', pages })
    await expect(
      mangaPageThumbService.resolve(13, { kind: 'stored', id: 5 }, 9)
    ).resolves.toBe(COVER)
  })

  it('falls back to the cover when no provider answers', async () => {
    getPages.mockResolvedValue({ provider: null, pages: [] })
    await expect(
      mangaPageThumbService.resolve(13, { kind: 'stored', id: 5 }, 0)
    ).resolves.toBe(COVER)
  })

  it('falls back to the cover when resolving throws', async () => {
    getPages.mockRejectedValue(new Error('db down'))
    await expect(
      mangaPageThumbService.resolve(13, { kind: 'stored', id: 5 }, 0)
    ).resolves.toBe(COVER)
  })

  it('falls back to the cover for a chapter known only by number', async () => {
    await expect(
      mangaPageThumbService.resolve(13, { kind: 'numbered', number: 4 }, 0)
    ).resolves.toBe(COVER)
    expect(getPages).not.toHaveBeenCalled()
  })
})
