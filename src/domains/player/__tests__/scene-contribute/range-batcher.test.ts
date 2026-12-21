/**
 * Range batching: 60 s cut, gaps, order, flush.
 *
 * @module domains/player/__tests__/scene-contribute/range-batcher
 */
import { describe, expect, it, vi } from 'vitest'
import { createRangeBatcher } from '@player/scene-contribute/range-batcher'
import { findWanted } from '@player/scene-contribute/wanted'

const f = (t: number) => ({ t, p: '0'.repeat(16), d: '1'.repeat(16) })

describe('createRangeBatcher', () => {
  it('reports start/end of a contiguous range on flush', () => {
    const onBatch = vi.fn()
    const b = createRangeBatcher({ onBatch })
    for (const t of [1000, 1333, 1666]) b.add(f(t))
    b.flush()
    expect(onBatch).toHaveBeenCalledWith({
      startMs: 1000,
      endMs: 1666,
      frames: [f(1000), f(1333), f(1666)],
    })
  })

  it('does not emit an empty batch', () => {
    const onBatch = vi.fn()
    createRangeBatcher({ onBatch }).flush()
    expect(onBatch).not.toHaveBeenCalled()
  })

  it('cuts after 60 s of media', () => {
    const onBatch = vi.fn()
    const b = createRangeBatcher({ onBatch })
    for (let t = 0; t <= 61_000; t += 1000) b.add(f(t))
    expect(onBatch).toHaveBeenCalledTimes(1)
    expect(onBatch.mock.calls[0][0]).toMatchObject({
      startMs: 0,
      endMs: 60_000,
    })
    b.flush()
    expect(onBatch.mock.calls[1][0]).toMatchObject({
      startMs: 61_000,
      endMs: 61_000,
    })
  })

  it('splits on a backward or large forward jump (seek)', () => {
    const onBatch = vi.fn()
    const b = createRangeBatcher({ onBatch })
    b.add(f(10_000))
    b.add(f(10_333))
    b.add(f(2_000))
    b.add(f(2_333))
    b.add(f(30_000))
    b.flush()
    expect(onBatch.mock.calls.map(([x]) => [x.startMs, x.endMs])).toEqual([
      [10_000, 10_333],
      [2_000, 2_333],
      [30_000, 30_000],
    ])
  })
})

describe('findWanted', () => {
  const wanted = [
    { startMs: 0, endMs: 5000 },
    { startMs: 20_000, endMs: 30_000 },
  ]
  it('returns the containing range, boundaries included', () => {
    expect(findWanted(wanted, 5000)).toBe(wanted[0])
    expect(findWanted(wanted, 25_000)).toBe(wanted[1])
  })
  it('returns undefined between ranges', () => {
    expect(findWanted(wanted, 10_000)).toBeUndefined()
  })
})
