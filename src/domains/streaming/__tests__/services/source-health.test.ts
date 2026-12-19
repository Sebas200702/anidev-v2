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
vi.mock('@streaming/cache/source-health', () => ({
  markSourceFailed,
  claimFailureReport,
}))
vi.mock('@streaming/repositories/episode-source', () => ({
  episodeSourceRepository: { getEpisodeSourceById },
}))

const { rankSourcesByHealth, recordSourceFailure, recordReportedFailure } =
  await import('@streaming/services/source-health')

const src = (id: string, priority: number) => ({ id, priority })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('rankSourcesByHealth', () => {
  it('moves failing sources last without dropping them', () => {
    const ranked = rankSourcesByHealth(
      [src('a', 1), src('b', 2), src('c', 3)],
      new Map([['a', 2]])
    )
    expect(ranked.map((s) => s.id)).toEqual(['b', 'c', 'a'])
  })

  it('orders by priority then id within each group', () => {
    const ranked = rankSourcesByHealth(
      [src('e', 2), src('d', 2), src('i', 1), src('a', 3)],
      new Map([['i', 1]])
    )
    expect(ranked.map((s) => s.id)).toEqual(['d', 'e', 'a', 'i'])
  })

  it('keeps the input order when every source failed', () => {
    const input = [src('c', 3), src('a', 1), src('b', 2)]
    const ranked = rankSourcesByHealth(
      input,
      new Map([
        ['a', 1],
        ['b', 1],
        ['c', 1],
      ])
    )
    expect(ranked.map((s) => s.id)).toEqual(['c', 'a', 'b'])
  })

  it('does not mutate the input', () => {
    const input = [src('b', 2), src('a', 1)]
    rankSourcesByHealth(input, new Map([['a', 1]]))
    expect(input.map((s) => s.id)).toEqual(['b', 'a'])
  })
})

describe('recordSourceFailure', () => {
  it('marks the failure under the episode that owns the source', async () => {
    getEpisodeSourceById.mockResolvedValue({ id: '9.sun.sub', episodeId: 9 })
    await recordSourceFailure('9.sun.sub')
    expect(markSourceFailed).toHaveBeenCalledWith(9, '9.sun.sub')
  })

  it('rejects with STREAM_SOURCE_NOT_FOUND when the row is gone', async () => {
    getEpisodeSourceById.mockResolvedValue(undefined)
    await expect(recordSourceFailure('9.sun.sub')).rejects.toMatchObject({
      code: 'STREAM_SOURCE_NOT_FOUND',
    })
    expect(markSourceFailed).not.toHaveBeenCalled()
  })
})

describe('recordReportedFailure', () => {
  beforeEach(() => {
    getEpisodeSourceById.mockResolvedValue({ id: '9.sun.sub', episodeId: 9 })
  })

  it('marks when the ip has not reported this source yet', async () => {
    claimFailureReport.mockResolvedValue(true)
    await recordReportedFailure('9.sun.sub', '1.2.3.4')
    expect(claimFailureReport).toHaveBeenCalledWith('1.2.3.4', '9.sun.sub')
    expect(markSourceFailed).toHaveBeenCalledExactlyOnceWith(9, '9.sun.sub')
  })

  it('skips the mark for a repeated report from the same ip', async () => {
    claimFailureReport.mockResolvedValue(false)
    await recordReportedFailure('9.sun.sub', '1.2.3.4')
    expect(markSourceFailed).not.toHaveBeenCalled()
  })
})
