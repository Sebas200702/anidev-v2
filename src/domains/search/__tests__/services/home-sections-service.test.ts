/**
 * Unit tests for the home sections composition.
 *
 * @module domains/search/__tests__/services/home-sections-service
 */
import { describe, expect, it, vi } from 'vitest'

const getShelves = vi.fn(async () => [{ kind: 'anime', items: [1] }])
const getFeature = vi.fn(async (kind: string) =>
  kind === 'spotlight' ? { malId: 7 } : undefined
)

vi.mock('@search/services/home-shelves', () => ({
  homeShelvesService: { getShelves },
}))
vi.mock('@search/services/home-trending', () => ({
  homeTrendingService: { getDossier: async () => [{ kind: 'anime' }] },
}))
vi.mock('@anime/services/anime-feature', () => ({
  animeFeatureService: { getFeature },
}))

const { homeSectionsService } = await import('@search/services/home-sections')

describe('homeSectionsService.getSections', () => {
  it('adds the feature blocks found, skipping anime already on the page', async () => {
    const sections = await homeSectionsService.getSections([1, 2], () => 0)

    expect(getFeature).toHaveBeenCalledWith(
      'spotlight',
      expect.any(Function),
      [1, 2]
    )
    expect(getFeature).toHaveBeenCalledWith(
      'banner',
      expect.any(Function),
      [1, 2, 7]
    )
    expect(sections.map(({ group }) => group).sort()).toEqual([
      'dossier',
      'shelf',
      'spotlight',
    ])
  })

  it('keeps the shelves when a feature block fails', async () => {
    getFeature.mockRejectedValueOnce(new Error('down'))

    const sections = await homeSectionsService.getSections([], () => 0)

    expect(sections.some(({ group }) => group === 'shelf')).toBe(true)
  })
})
