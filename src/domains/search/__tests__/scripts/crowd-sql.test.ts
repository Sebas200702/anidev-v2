/**
 * Insert shape and shared-frame filter of the crowd verifier (S29).
 *
 * @module domains/search/__tests__/scripts/crowd-sql
 */
import { describe, expect, it, vi } from 'vitest'
import {
  filterCrowdFrames,
  isLowInfoHash,
} from '../../../../../scripts/scene-index/crowd-filter'
import { insertCrowdFrames } from '../../../../../scripts/scene-index/crowd-sql'

const fakeDb = (rows: Record<string, unknown>[] = [], rowCount = 2) => ({
  query: vi.fn(async () => ({ rows, rowCount })),
})

describe('insertCrowdFrames', () => {
  it('is an idempotent unnest insert with signed hashes and null segment', async () => {
    const db = fakeDb()
    const n = await insertCrowdFrames(db, [
      {
        animeId: 1,
        episode: 2,
        ptsMs: 300,
        phash: 2n ** 63n,
        dhash: 5n,
        source: 'crowd:sun',
      },
      {
        animeId: 1,
        episode: 2,
        ptsMs: 600,
        phash: 1n,
        dhash: 6n,
        source: 'crowd:sun',
      },
    ])
    expect(n).toBe(2)
    const [text, values] = db.query.mock.calls[0] as unknown as [
      string,
      unknown[][],
    ]
    expect(text).toContain('INSERT INTO scene_frame')
    expect(text).toContain('ON CONFLICT DO NOTHING')
    expect(text).toContain('NULL')
    expect(values[0]).toEqual([1, 1])
    expect(values[2]).toEqual([300, 600])
    expect(values[3]).toEqual([(-(2n ** 63n)).toString(), '1'])
    expect(values[5]).toEqual(['crowd:sun', 'crowd:sun'])
  })

  it('skips the query for an empty batch', async () => {
    const db = fakeDb()
    expect(await insertCrowdFrames(db, [])).toBe(0)
    expect(db.query).not.toHaveBeenCalled()
  })
})

describe('filterCrowdFrames', () => {
  const frame = (ptsMs: number, p: bigint, d: bigint) => ({
    ptsMs,
    phash: p,
    dhash: d,
  })
  const info = 0x5555555555555555n

  it('flags low-information dHashes', () => {
    expect(isLowInfoHash(0n)).toBe(true)
    expect(isLowInfoHash(2n ** 64n - 1n)).toBe(true)
    expect(isLowInfoHash(info)).toBe(false)
  })

  it('drops flat frames and frames Postgres reports as shared', async () => {
    // ordinality is 1-based over the informative frames only
    const db = fakeDb([{ i: 1 }])
    const out = await filterCrowdFrames(db, 1, [
      frame(0, 0n, 0n),
      frame(100, 0x1111n, info),
      frame(200, 0xf0f0f0f0n, info),
    ])
    expect(out).toMatchObject({ flat: 1, shared: 1 })
    expect(out.keep.map((f) => f.ptsMs)).toEqual([200])
    expect(db.query).toHaveBeenCalledTimes(8)
  })

  it('computes the distance in SQL against other anime only', async () => {
    const db = fakeDb([])
    await filterCrowdFrames(db, 7, [frame(100, 1n, info)])
    const [text, values] = db.query.mock.calls[0] as unknown as [
      string,
      unknown[],
    ]
    expect(text).toContain('f.anime_id <> $1')
    expect(text).toContain('bit_count')
    expect(values[0]).toBe(7)
    expect(values[3]).toBe(4)
  })
})
