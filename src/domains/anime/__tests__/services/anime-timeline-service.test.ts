/**
 * Tests for {@link animeTimelineService}.
 *
 * @module domains/anime/__tests__/services/anime-timeline-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
vi.mock('@lib/cache/config', () => ({ CacheTtl: { Stale: 1, Long: 3 } }))
vi.mock('@anime/cache/anime-timeline', () => ({
  animeTimelineCache: {
    key: (id: number) => `k:${id}`,
    get: vi.fn(),
    set: vi.fn(),
  },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id }: { entity_id: number }) =>
    `/media/anime/${entity_id}`,
}))

const { getSequelChain, getBranches, getStoryEdges } = vi.hoisted(() => ({
  getSequelChain: vi.fn(),
  getBranches: vi.fn(),
  getStoryEdges: vi.fn(),
}))
vi.mock('@anime/repositories/anime-watch-order', () => ({
  animeWatchOrderRepository: { getSequelChain },
}))
vi.mock('@anime/repositories/anime-timeline', () => ({
  animeTimelineRepository: { getBranches, getStoryEdges },
}))

const { animeTimelineService } = await import('@anime/services/anime-timeline')
const cacheModule = await import('@lib/cache')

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
  getStoryEdges.mockResolvedValue([])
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
      order: { active: 'release', storyAvailable: false },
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
      order: { active: 'release', storyAvailable: false },
    })
    expect(getBranches).not.toHaveBeenCalled()
  })

  it('propagates repository failures', async () => {
    getSequelChain.mockRejectedValue(new Error('db down'))
    await expect(animeTimelineService.getTimeline(1)).rejects.toThrow('db down')
  })

  it('keeps the release order by default and flags story availability', async () => {
    getSequelChain.mockResolvedValue([row(10, 2020), row(11, 2021)])
    getStoryEdges.mockResolvedValue([{ fromMalId: 11, toMalId: 10 }])

    const timeline = await animeTimelineService.getTimeline(10)

    expect(getStoryEdges).toHaveBeenCalledWith([10, 11])
    expect(timeline.main.map((e) => e.malId)).toEqual([10, 11])
    expect(timeline.order).toEqual({ active: 'release', storyAvailable: true })
  })

  it('orders the main path by story when asked', async () => {
    getSequelChain.mockResolvedValue([row(10, 2020), row(11, 2021)])
    getStoryEdges.mockResolvedValue([{ fromMalId: 11, toMalId: 10 }])

    const timeline = await animeTimelineService.getTimeline(10, 'story')

    expect(
      timeline.main.map((e) => [e.malId, e.position, e.isCurrent])
    ).toEqual([
      [11, 1, false],
      [10, 2, true],
    ])
    expect(timeline.order.active).toBe('story')
  })

  it('has no story order when both orders match', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013), row(2, 2017)])
    getStoryEdges.mockResolvedValue([{ fromMalId: 1, toMalId: 2 }])

    const timeline = await animeTimelineService.getTimeline(1, 'story')

    expect(timeline.order).toEqual({ active: 'release', storyAvailable: false })
  })

  it('falls back to release order on contradicting edges', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013), row(2, 2017)])
    getStoryEdges.mockResolvedValue([
      { fromMalId: 1, toMalId: 2 },
      { fromMalId: 2, toMalId: 1 },
    ])

    const timeline = await animeTimelineService.getTimeline(1, 'story')

    expect(timeline.main.map((e) => e.malId)).toEqual([1, 2])
    expect(timeline.order).toEqual({ active: 'release', storyAvailable: false })
  })

  it('skips the edge query for a standalone title', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013)])
    getBranches.mockResolvedValue([branchRow(9, 1)])
    await animeTimelineService.getTimeline(1, 'story')
    expect(getStoryEdges).not.toHaveBeenCalled()
  })

  it('serves both orders from one cached load', async () => {
    getSequelChain.mockResolvedValue([row(10, 2020), row(11, 2021)])
    getStoryEdges.mockResolvedValue([{ fromMalId: 11, toMalId: 10 }])
    const withStaleCache = vi.mocked(cacheModule.withStaleCache)
    const cached = new Map<string, unknown>()
    withStaleCache.mockImplementation((async (opts: {
      key: string
      compute: () => Promise<unknown>
    }) => {
      if (!cached.has(opts.key)) cached.set(opts.key, await opts.compute())
      return { value: cached.get(opts.key), isStale: false }
    }) as never)

    const release = await animeTimelineService.getTimeline(10)
    const story = await animeTimelineService.getTimeline(10, 'story')

    expect(release.main.map((e) => e.malId)).toEqual([10, 11])
    expect(story.main.map((e) => e.malId)).toEqual([11, 10])
    expect(getSequelChain).toHaveBeenCalledTimes(1)
    expect(getBranches).toHaveBeenCalledTimes(1)
    expect(getStoryEdges).toHaveBeenCalledTimes(1)
    expect(withStaleCache.mock.calls[0][0].key).toBe('k:10')
  })

  it('loads branches and story edges in parallel', async () => {
    getSequelChain.mockResolvedValue([row(1, 2013), row(2, 2017)])
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    getBranches.mockImplementation(async () => {
      await gate
      return []
    })
    getStoryEdges.mockImplementation(async () => {
      release()
      return []
    })
    // Deadlocks (test timeout) if edges only start after branches resolve.
    await animeTimelineService.getTimeline(1)
    expect(getStoryEdges).toHaveBeenCalledTimes(1)
  })
})
