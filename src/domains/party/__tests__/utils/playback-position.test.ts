import { describe, expect, it } from 'vitest'
import { derivePosition } from '@party/utils/playback-position'

const state = (overrides: { status?: string; rate?: number }) => ({
  uid: 'item-1',
  status: overrides.status ?? 'playing',
  positionAt: { position: 10, wallClock: 1_000_000 },
  rate: overrides.rate ?? 1,
})

describe('derivePosition', () => {
  it('advances by elapsed wall-clock time while playing', () => {
    expect(derivePosition(state({}), 1_004_000)).toBeCloseTo(14)
  })

  it('scales the advance by the playback rate', () => {
    expect(derivePosition(state({ rate: 1.5 }), 1_004_000)).toBeCloseTo(16)
  })

  it('does not advance while paused', () => {
    expect(derivePosition(state({ status: 'paused' }), 1_009_000)).toBe(10)
  })

  it('does not advance while idle or buffering', () => {
    expect(derivePosition(state({ status: 'idle' }), 1_009_000)).toBe(10)
    expect(derivePosition(state({ status: 'buffering' }), 1_009_000)).toBe(10)
  })

  it('never goes backwards when the reader clock is behind the writer', () => {
    expect(derivePosition(state({}), 990_000)).toBe(10)
  })
})
