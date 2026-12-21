/**
 * Unit tests for the search execution recorder.
 *
 * @module domains/search/__tests__/services/search-page-record
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const recordStats = vi.fn()
const getRuns = vi.fn()
const recordHistory = vi.fn()
const warn = vi.fn()

vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

vi.mock('@search/services/search-query-stats', () => ({
  searchQueryStatsService: { record: recordStats, getRuns },
}))
vi.mock('@search/services/search-history', () => ({
  searchHistoryService: { record: recordHistory },
}))

const { recordSearchExecution } = await import(
  '@search/services/search-page/record'
)

const state = (over: Record<string, unknown> = {}) => ({
  type: 'staff' as const,
  genre: [],
  status: [],
  format: [],
  page: 1,
  ...over,
})

describe('recordSearchExecution', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    recordStats.mockResolvedValue(3)
    getRuns.mockResolvedValue(3)
  })

  it('counts a query with results on page 1, reads it on later pages', async () => {
    expect(
      await recordSearchExecution({ state: state({ q: 'kana' }), total: 4 })
    ).toBe(3)
    expect(recordStats).toHaveBeenCalledWith('/search/staff/q-kana')
    await recordSearchExecution({
      state: state({ q: 'kana', page: 2 }),
      total: 4,
    })
    expect(getRuns).toHaveBeenCalledWith('/search/staff/q-kana')
  })

  it('never counts a query without results', async () => {
    expect(
      await recordSearchExecution({ state: state({ q: 'zzz' }), total: 0 })
    ).toBe(0)
    expect(recordStats).not.toHaveBeenCalled()
  })

  it('records history for a filter-only search of a signed-in user', async () => {
    await recordSearchExecution({
      state: state({ kind: ['voice-actor'] }),
      total: 10,
      userId: 'u1',
    })
    expect(recordHistory).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1', scope: 'staff', query: null })
    )
  })

  it('does not wait for, nor fail on, the history write', async () => {
    recordHistory.mockReturnValue(new Promise(() => undefined))
    await expect(
      recordSearchExecution({
        state: state({ q: 'kana' }),
        total: 4,
        userId: 'u1',
      })
    ).resolves.toBe(3)

    recordHistory.mockRejectedValue(new Error('db down'))
    await expect(
      recordSearchExecution({
        state: state({ q: 'kana' }),
        total: 4,
        userId: 'u1',
      })
    ).resolves.toBe(3)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(warn).toHaveBeenCalled()
  })

  it('skips history for a plain browse or an anonymous user', async () => {
    await recordSearchExecution({ state: state(), total: 10, userId: 'u1' })
    await recordSearchExecution({ state: state({ q: 'kana' }), total: 1 })
    expect(recordHistory).not.toHaveBeenCalled()
  })
})

describe('recordSearchExecution for an image search (S27)', () => {
  it('records nothing: no counter, no history', async () => {
    vi.clearAllMocks()
    const img = `auto-${'c'.repeat(64)}`
    expect(
      await recordSearchExecution({
        state: state({ type: 'anime', img, genre: ['action'] }),
        total: 5,
        userId: 'u1',
      })
    ).toBe(0)
    expect(recordStats).not.toHaveBeenCalled()
    expect(getRuns).not.toHaveBeenCalled()
    expect(recordHistory).not.toHaveBeenCalled()
  })
})
