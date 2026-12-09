import { describe, expect, it } from 'vitest'
import {
  capByRecency,
  normalizeScore,
} from '@user/services/list-import/helpers'
import type { ImportedListEntry } from '@user/services/list-import/types'

const entry = (malId: number, seconds: number): ImportedListEntry => ({
  malId,
  status: 'watching',
  score: null,
  episodesWatched: null,
  updatedAt: new Date(seconds * 1000),
})

describe('normalizeScore', () => {
  it.each([
    [0, null],
    [null, null],
    [undefined, null],
    [0.5, 1],
    [7.5, 7.5],
    [12, 10],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeScore(input)).toBe(expected)
  })
})

describe('capByRecency', () => {
  it('keeps the most recent entries and flags truncation', () => {
    const result = capByRecency(
      [entry(1, 100), entry(2, 300), entry(3, 200)],
      2
    )
    expect(result.entries.map((e) => e.malId)).toEqual([2, 3])
    expect(result.truncated).toBe(true)
  })

  it('does not flag truncation at or under the cap', () => {
    const result = capByRecency([entry(1, 100), entry(2, 200)], 2)
    expect(result.entries).toHaveLength(2)
    expect(result.truncated).toBe(false)
  })
})
