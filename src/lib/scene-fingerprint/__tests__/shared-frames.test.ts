import { describe, expect, it } from 'vitest'
import {
  flagSharedFrames,
  type FrameHashColumns,
} from '@lib/scene-fingerprint/shared-frames'

/** Rows as [anime, phashHi, phashLo, dhashHi, dhashLo]. */
const cols = (rows: number[][]): FrameHashColumns => ({
  group: Uint32Array.from(rows.map((r) => r[0])),
  phashHi: Uint32Array.from(rows.map((r) => r[1])),
  phashLo: Uint32Array.from(rows.map((r) => r[2])),
  dhashHi: Uint32Array.from(rows.map((r) => r[3])),
  dhashLo: Uint32Array.from(rows.map((r) => r[4])),
})
const flags = (rows: number[][], radius: number, minGroups = 2) =>
  Array.from(flagSharedFrames(cols(rows), { radius, minGroups }))

describe('flagSharedFrames', () => {
  it('flags identical hashes that appear in two different anime', () => {
    expect(
      flags(
        [
          [1, 7, 8, 9, 10],
          [2, 7, 8, 9, 10],
          [3, 100, 200, 300, 400],
        ],
        0
      )
    ).toEqual([1, 1, 0])
  })

  it('does not flag repeats inside one anime', () => {
    expect(
      flags(
        [
          [1, 7, 8, 9, 10],
          [1, 7, 8, 9, 10],
        ],
        0
      )
    ).toEqual([0, 0])
  })

  it('needs the radius to flag near-duplicates across anime', () => {
    const near = [
      [1, 0, 0, 0, 0],
      [2, 0b111, 0, 0, 0],
    ]
    expect(flags(near, 0)).toEqual([0, 0])
    expect(flags(near, 2)).toEqual([0, 0])
    expect(flags(near, 3)).toEqual([1, 1])
  })

  it('sums the distance over pHash and dHash together', () => {
    const rows = [
      [1, 0, 0, 0, 0],
      [2, 0b11, 0, 0b11, 0],
    ]
    expect(flags(rows, 3)).toEqual([0, 0])
    expect(flags(rows, 4)).toEqual([1, 1])
  })

  it('finds neighbours whose differing bits fall in any 16-bit band', () => {
    const base = [0xffff0000, 0x0000ffff, 0xaaaaaaaa, 0x55555555]
    for (let bit = 0; bit < 128; bit += 9) {
      const w = base.slice()
      w[bit >> 5] = (w[bit >> 5] ^ (1 << (bit & 31))) >>> 0
      expect(
        flags(
          [
            [1, ...base],
            [2, ...w],
          ],
          1
        )
      ).toEqual([1, 1])
    }
  })

  it('requires minGroups distinct anime within the radius', () => {
    const rows = [
      [1, 5, 5, 5, 5],
      [2, 5, 5, 5, 5],
      [3, 9, 9, 9, 9],
      [4, 9, 9, 9, 9],
      [5, 9, 9, 9, 9],
    ]
    expect(flags(rows, 0, 3)).toEqual([0, 0, 1, 1, 1])
  })

  it('rejects a radius the bands cannot guarantee', () => {
    expect(() => flags([[1, 0, 0, 0, 0]], 8)).toThrow(/radius/)
  })

  it('handles no rows', () => {
    expect(flags([], 4)).toEqual([])
  })
})
