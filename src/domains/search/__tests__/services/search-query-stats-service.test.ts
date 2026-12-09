/**
 * Unit tests for the anonymous search-query counter service.
 *
 * @module domains/search/__tests__/services/search-query-stats-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const increment = vi.fn()
const getRuns = vi.fn()

vi.mock('@search/repositories/search-query-stats', () => ({
  searchQueryStatsRepository: { increment, getRuns },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

const { searchQueryStatsService } = await import(
  '@search/services/search-query-stats'
)

describe('searchQueryStatsService.record', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the run count the repository reports', async () => {
    increment.mockResolvedValueOnce(3)
    await expect(
      searchQueryStatsService.record('/search/anime/q-berserk')
    ).resolves.toBe(3)
    expect(increment).toHaveBeenCalledWith('/search/anime/q-berserk')
  })

  it('never throws: a repository failure counts as 0 runs (fail closed)', async () => {
    increment.mockRejectedValueOnce(new Error('db down'))
    await expect(
      searchQueryStatsService.record('/search/anime/q-berserk')
    ).resolves.toBe(0)
  })

  it('skips paths longer than the stored maximum', async () => {
    const path = `/search/anime/q-${'a'.repeat(400)}`
    await expect(searchQueryStatsService.record(path)).resolves.toBe(0)
    expect(increment).not.toHaveBeenCalled()
  })
})

describe('searchQueryStatsService.getRuns', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads without incrementing', async () => {
    getRuns.mockResolvedValueOnce(4)
    await expect(
      searchQueryStatsService.getRuns('/search/anime/q-berserk')
    ).resolves.toBe(4)
    expect(increment).not.toHaveBeenCalled()
  })

  it('reports 0 when the read fails', async () => {
    getRuns.mockRejectedValueOnce(new Error('db down'))
    await expect(
      searchQueryStatsService.getRuns('/search/anime/q-berserk')
    ).resolves.toBe(0)
  })
})

describe('searchQueryStatsService.isEstablished', () => {
  it.each([
    [0, false],
    [1, false],
    [2, true],
    [10, true],
  ])('%i runs → %s', (runs, expected) => {
    expect(searchQueryStatsService.isEstablished(runs)).toBe(expected)
  })
})
