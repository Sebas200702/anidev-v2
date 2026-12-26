import { mangaCalendarService } from '@manga/services/manga-calendar/service'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@manga/cache/manga-calendar', () => ({
  mangaCalendarCache: {
    wrap: (_key: string, load: () => unknown) => load(),
  },
}))
vi.mock('@manga/repositories/manga-calendar', () => ({
  mangaCalendarRepository: {
    findPublished: async () => [{ malId: 2, genres: null }],
  },
}))

describe('mangaCalendarService.getChapters', () => {
  it('points each poster at the stored cover', async () => {
    const [chapter] = await mangaCalendarService.getChapters(
      '2026-12-21',
      '2026-12-27'
    )

    expect(chapter.posterUrl).toMatch(/^\/media\/manga\/2\/cover\/large/)
  })
})
