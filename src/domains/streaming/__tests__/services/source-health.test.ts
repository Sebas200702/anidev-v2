/**
 * Unit tests for source health ranking and failure recording.
 *
 * @module domains/streaming/__tests__/services/source-health
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const { markSourceFailed, claimFailureReport, getEpisodeSourceById } =
  vi.hoisted(() => ({
    markSourceFailed: vi.fn(),
    claimFailureReport: vi.fn(),
    getEpisodeSourceById: vi.fn(),
  }))
vi.mock('../../cache/source-health', () => ({
  markSourceFailed,
  claimFailureReport,
}))
vi.mock('../../repositories/episode-source', () => ({
  episodeSourceRepository: { getEpisodeSourceById },
}))

const { rankSourcesByHealth, recordSourceFailure, recordReportedFailure } =
  await import('../../services/source-health')

const src = (id: number, priority: number) => ({ id, priority })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('rankSourcesByHealth', () => {
  it('moves failing sources last without dropping them', () => {
    const ranked = rankSourcesByHealth(
      [src(1, 1), src(2, 2), src(3, 3)],
      new Map([[1, 2]])
    )
    expect(ranked.map((s) => s.id)).toEqual([2, 3, 1])
  })

  it('orders by priority then id within each group', () => {
    const ranked = rankSourcesByHealth(
      [src(5, 2), src(4, 2), src(9, 1), src(1, 3)],
      new Map([[9, 1]])
    )
    expect(ranked.map((s) => s.id)).toEqual([4, 5, 1, 9])
  })

  it('keeps the input order when every source failed', () => {
    const input = [src(3, 3), src(1, 1), src(2, 2)]
    const ranked = rankSourcesByHealth(
      input,
      new Map([
        [1, 1],
        [2, 1],
        [3, 1],
      ])
    )
    expect(ranked.map((s) => s.id)).toEqual([3, 1, 2])
  })

  it('does not mutate the input', () => {
    const input = [src(2, 2), src(1, 1)]
    rankSourcesByHealth(input, new Map([[1, 1]]))
    expect(input.map((s) => s.id)).toEqual([2, 1])
  })
})

describe('recordSourceFailure', () => {
  it('marks the failure under the episode that owns the source', async () => {
    getEpisodeSourceById.mockResolvedValue({ id: 113, episodeId: 9 })
    await recordSourceFailure(113)
    expect(markSourceFailed).toHaveBeenCalledWith(9, 113)
  })

  it('rejects with STREAM_SOURCE_NOT_FOUND when the row is gone', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    await expect(recordSourceFailure(113)).rejects.toMatchObject({
      code: 'STREAM_SOURCE_NOT_FOUND',
    })
    expect(markSourceFailed).not.toHaveBeenCalled()
  })
})

describe('recordReportedFailure', () => {
  beforeEach(() => {
    getEpisodeSourceById.mockResolvedValue({ id: 113, episodeId: 9 })
  })

  it('marks when the ip has not reported this source yet', async () => {
    claimFailureReport.mockResolvedValue(true)
    await recordReportedFailure(113, '1.2.3.4')
    expect(claimFailureReport).toHaveBeenCalledWith('1.2.3.4', 113)
    expect(markSourceFailed).toHaveBeenCalledExactlyOnceWith(9, 113)
  })

  it('skips the mark for a repeated report from the same ip', async () => {
    claimFailureReport.mockResolvedValue(false)
    await recordReportedFailure(113, '1.2.3.4')
    expect(markSourceFailed).not.toHaveBeenCalled()
  })
})
