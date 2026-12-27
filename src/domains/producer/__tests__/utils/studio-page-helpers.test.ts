/**
 * Studio page helpers: tabs, info rows, hero image and genre bars.
 *
 * @module domains/producer/__tests__/utils/studio-page-helpers
 */
import type { StudioPage } from '@producer/services/producer-studio'
import { describe, expect, it, vi } from 'vitest'

const buildHeroImage = vi.hoisted(() => vi.fn(() => ({ imageUrl: '/hero' })))
vi.mock('@producer/mappers/producer-page', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  buildHeroImage,
}))
vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl: () => '/x' }))

const {
  buildGenreTags,
  buildStudioHeroImage,
  buildStudioInfoRows,
  getStudioTabs,
} = await import('@producer/utils/studio-page/helpers')

const studio = (over: Partial<StudioPage> = {}) =>
  ({
    established: 'Jul 12, 1985',
    facts: {},
    aliases: ['KyoAni', 'KA'],
    popular: [{ malId: 1 }],
    media: [],
    summary: { anime: 1420, avgScore: 7.359, firstYear: 1991, lastYear: 2027 },
    ...over,
  }) as unknown as StudioPage

describe('getStudioTabs', () => {
  it('adds the anime tab with its count when the studio has anime', () => {
    expect(getStudioTabs(studio()).map((tab) => tab.id)).toEqual([
      'overview',
      'anime',
    ])
    expect(getStudioTabs(studio())[1]).toMatchObject({ count: 1420 })
  })

  it('shows only the overview without anime', () => {
    const page = studio({ summary: { anime: 0 } as never })
    expect(getStudioTabs(page)).toEqual([{ id: 'overview', label: 'Overview' }])
  })

  it('adds the media tab with its count when the studio has logos', () => {
    const media = [{ id: 1 }, { id: 2 }] as StudioPage['media']
    expect(getStudioTabs(studio({ media })).at(-1)).toMatchObject({
      id: 'media',
      count: 2,
    })
  })
})

describe('buildStudioInfoRows', () => {
  it('formats every row', () => {
    const rows = buildStudioInfoRows(studio())
    expect(rows).toContainEqual({ label: 'Anime', value: '1,420' })
    expect(rows).toContainEqual({ label: 'Avg. score', value: '7.36' })
    expect(rows).toContainEqual({ label: 'Also', value: 'KyoAni, KA' })
    expect(rows).toContainEqual({ label: 'Established', value: 'Jul 12, 1985' })
  })

  it('adds the country when known', () => {
    const rows = buildStudioInfoRows(studio({ country: 'Japan' }))
    expect(rows).toContainEqual({ label: 'Country', value: 'Japan' })
  })

  it('leaves unknown values empty', () => {
    const rows = buildStudioInfoRows(
      studio({
        established: null,
        aliases: [],
        summary: { anime: 0, avgScore: null } as never,
      })
    )
    const value = (label: string) => rows.find((r) => r.label === label)?.value
    expect(value('Established')).toBe('')
    expect(value('Anime')).toBe('')
    expect(value('Avg. score')).toBe('')
    expect(value('Also')).toBe('')
  })
})

describe('buildStudioHeroImage', () => {
  it('uses the most popular anime as the top work', () => {
    const page = studio()
    expect(buildStudioHeroImage(page)).toEqual({ imageUrl: '/hero' })
    expect(buildHeroImage).toHaveBeenCalledWith({
      ...page,
      topWork: page.popular[0],
    })
  })
})

describe('buildGenreTags', () => {
  it('links each genre to its catalog with the count', () => {
    expect(buildGenreTags([{ name: 'Sci-Fi', count: 49 }], 'manga')).toEqual([
      { name: 'Sci-Fi', count: 49, href: '/search/manga/genre-sci-fi' },
    ])
  })
})
