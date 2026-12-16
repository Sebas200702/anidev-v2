/**
 * Unit tests for the home sections composition.
 *
 * @module domains/search/__tests__/services/home-sections-service
 */
import { describe, expect, it, vi } from 'vitest'

const getShelves = vi.fn(async () => [{ kind: 'anime', items: [1] }])
const getFeatures = vi.fn(async () => ({
  spotlight: { malId: 7 },
  banner: undefined,
}))

vi.mock('@search/services/home-shelves', () => ({
  homeShelvesService: { getShelves },
}))
vi.mock('@search/services/home-trending', () => ({
  homeTrendingService: { getDossier: async () => [{ kind: 'anime' }] },
}))
vi.mock('@anime/services/anime-feature', () => ({
  animeFeatureService: { getFeatures },
}))

const { homeSectionsService } = await import('@search/services/home-sections')

describe('homeSectionsService.getSections', () => {
  it('adds the feature blocks found, skipping anime already on the page', async () => {
    const sections = await homeSectionsService.getSections([1, 2], () => 0)

    expect(getFeatures).toHaveBeenCalledWith(expect.any(Function), [1, 2])
    expect(sections.map(({ group }) => group).sort()).toEqual([
      'dossier',
      'shelf',
      'spotlight',
    ])
  })

  it('keeps the shelves when a feature block fails', async () => {
    getFeatures.mockRejectedValueOnce(new Error('down'))

    const sections = await homeSectionsService.getSections([], () => 0)

    expect(sections.some(({ group }) => group === 'shelf')).toBe(true)
  })

  it('starts shelves before the excluded ids resolve and waits for them to pick features', async () => {
    getShelves.mockClear()
    getFeatures.mockClear()
    let resolveIds: (ids: number[]) => void = () => {}
    const ids = new Promise<number[]>((resolve) => {
      resolveIds = resolve
    })

    const pending = homeSectionsService.getSections(ids, () => 0)
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(getShelves).toHaveBeenCalledTimes(1)
    expect(getFeatures).not.toHaveBeenCalled()
    resolveIds([5])
    await pending
    expect(getFeatures).toHaveBeenCalledWith(expect.any(Function), [5])
  })
})
