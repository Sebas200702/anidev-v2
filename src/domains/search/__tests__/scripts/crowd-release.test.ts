/**
 * Pending-marker release of finished crowd batches (S29).
 *
 * @module domains/search/__tests__/scripts/crowd-release
 */
import { describe, expect, it, vi } from 'vitest'
import { releaseBatch } from '../../../../../scripts/scene-index/crowd-release'

const entry = { animeId: 46, episode: 3, startMs: 125_000, ipHash: 'abc' }

describe('releaseBatch', () => {
  it('deletes the minute pending marker and frees one IP slot', async () => {
    const r = { del: vi.fn(async () => 1), decr: vi.fn(async () => 4) }
    await releaseBatch(r, entry)
    expect(r.del).toHaveBeenCalledWith('scene:crowd:pending:v1:46:3:2')
    expect(r.decr).toHaveBeenCalledWith('scene:crowd:ipq:v1:abc')
  })

  it('removes a counter that went negative', async () => {
    const r = { del: vi.fn(async () => 1), decr: vi.fn(async () => -1) }
    await releaseBatch(r, entry)
    expect(r.del).toHaveBeenLastCalledWith('scene:crowd:ipq:v1:abc')
  })
})
