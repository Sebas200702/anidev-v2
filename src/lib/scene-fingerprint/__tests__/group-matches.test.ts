import { describe, expect, it } from 'vitest'
import { groupMatches } from '@lib/scene-fingerprint/group-matches'

describe('groupMatches', () => {
  it('merges hits of one file within 5 s, keeping the minimum distance', () => {
    const out = groupMatches([
      { file: 1, ptsMs: 10_000, distance: 9 },
      { file: 1, ptsMs: 12_000, distance: 3 },
      { file: 1, ptsMs: 14_000, distance: 7 },
    ])
    expect(out).toEqual([
      { file: 1, ptsMs: 12_000, distance: 3, fromMs: 10_000, toMs: 14_000 },
    ])
  })

  it('chains: each hit within 5 s of the previous one joins the group', () => {
    const out = groupMatches([
      { file: 1, ptsMs: 0, distance: 5 },
      { file: 1, ptsMs: 5_000, distance: 4 },
      { file: 1, ptsMs: 10_000, distance: 6 },
    ])
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ fromMs: 0, toMs: 10_000, distance: 4 })
  })

  it('splits when the gap is larger than 5 s', () => {
    const out = groupMatches([
      { file: 1, ptsMs: 0, distance: 5 },
      { file: 1, ptsMs: 5_001, distance: 4 },
    ])
    expect(out.map((m) => m.ptsMs)).toEqual([5_001, 0])
  })

  it('never merges across files and sorts by ascending distance', () => {
    const out = groupMatches([
      { file: 2, ptsMs: 0, distance: 8 },
      { file: 1, ptsMs: 0, distance: 2 },
      { file: 3, ptsMs: 0, distance: 5 },
    ])
    expect(out.map((m) => m.file)).toEqual([1, 3, 2])
  })

  it('returns at most `limit` groups (default 10)', () => {
    const hits = Array.from({ length: 25 }, (_, i) => ({
      file: i,
      ptsMs: 0,
      distance: i,
    }))
    expect(groupMatches(hits)).toHaveLength(10)
    expect(groupMatches(hits, 5_000, 3)).toHaveLength(3)
  })

  it('handles unsorted input and an empty list', () => {
    expect(groupMatches([])).toEqual([])
    const out = groupMatches([
      { file: 1, ptsMs: 4_000, distance: 1 },
      { file: 1, ptsMs: 0, distance: 2 },
    ])
    expect(out).toHaveLength(1)
  })
})
