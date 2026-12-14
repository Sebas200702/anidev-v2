/**
 * Tests for {@link animeTimelineService}.
 *
 * @module domains/anime/__tests__/services/anime-timeline-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id }: { entity_id: number }) =>
    `/media/anime/${entity_id}`,
}))

const { getSequelChain, getBranches } = vi.hoisted(() => ({
  getSequelChain: vi.fn(),
  getBranches: vi.fn(),
}))
vi.mock('@anime/repositories/anime-watch-order', () => ({
  animeWatchOrderRepository: { getSequelChain },
}))
vi.mock('@anime/repositories/anime-timeline', () => ({
  animeTimelineRepository: { getBranches },
}))

const { animeTimelineService } = await import('@anime/services/anime-timeline')

const row = (malId: number, year: number) => ({
  malId,
  title: `Anime ${malId}`,
  titleEnglish: null,
  type: 'TV',
  episodes: 12,
  status: 'Finished Airing',
  year,
  season: 'fall',
  airedFrom: null,
})
const branchRow = (malId: number, anchorMalId: number) => ({
  ...row(malId, 2015),
  anchorMalId,
  relationType: 'Side Story',
  members: 100,
})

beforeEach(() => {
  vi.clearAllMocks()
  getBranches.mockResolvedValue([])
})

describe('animeTimelineService.getTimeline', () => {
  it('combines the main chain and its branches', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013), row(2, 2017)])
    getBranches.mockResolvedValue([branchRow(9, 2)])

    const timeline = await animeTimelineService.getTimeline(2)

    expect(getBranches).toHaveBeenCalledWith([1, 2])
    expect(
      timeline.main.map((e) => [e.malId, e.position, e.isCurrent])
    ).toEqual([
      [1, 1, false],
      [2, 2, true],
    ])
    expect(timeline.branches).toHaveLength(1)
    expect(timeline.branches[0]).toMatchObject({
      malId: 9,
      kind: 'side-story',
      anchorMalId: 2,
    })
  })

  it('is empty for a standalone title without branches', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013)])
    expect(await animeTimelineService.getTimeline(1)).toEqual({
      main: [],
      branches: [],
    })
  })

  it('keeps a standalone title that has branches', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013)])
    getBranches.mockResolvedValue([branchRow(9, 1)])
    const timeline = await animeTimelineService.getTimeline(1)
    expect(timeline.main).toHaveLength(1)
    expect(timeline.branches).toHaveLength(1)
  })

  it('is empty when the current title is not in its chain', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013), row(3, 2019)])
    expect(await animeTimelineService.getTimeline(2)).toEqual({
      main: [],
      branches: [],
    })
    expect(getBranches).not.toHaveBeenCalled()
  })

  it('propagates repository failures', async () => {
    getSequelChain.mockRejectedValue(new Error('db down'))
    await expect(animeTimelineService.getTimeline(1)).rejects.toThrow('db down')
  })
})
