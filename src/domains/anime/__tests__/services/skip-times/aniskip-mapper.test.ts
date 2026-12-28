import { describe, expect, it } from 'vitest'
import {
  LENGTH_TOLERANCE_SECONDS,
  mapAniSkipSegments,
} from '@anime/services/skip-times/aniskip-mapper'

const result = (
  skipType: string,
  startTime: number,
  endTime: number,
  episodeLength: number
) => ({ skipType, interval: { startTime, endTime }, episodeLength })

describe('mapAniSkipSegments', () => {
  it('maps op/ed for the matching cut (Frieren ep 1, 1559.9 s)', () => {
    expect(
      mapAniSkipSegments(
        {
          found: true,
          results: [
            result('ed', 1460, 1560, 1561),
            result('op', 3.221, 93.221, 1559.949),
          ],
        },
        1559.935
      )
    ).toEqual([
      { kind: 'Opening', startSeconds: 3.221, endSeconds: 93.221 },
      { kind: 'Ending', startSeconds: 1460, endSeconds: 1559.935 },
    ])
  })

  it('drops results from a different release cut', () => {
    const segments = mapAniSkipSegments(
      {
        found: true,
        results: [
          result('op', 0, 96.252, 1440.022),
          result('ed', 1417.135, 1507.135, 1510.102),
        ],
      },
      1559.935
    )
    expect(segments).toEqual([])
  })

  it('keeps a result exactly at the tolerance and drops one just beyond', () => {
    const at = result('op', 10, 100, 1000 + LENGTH_TOLERANCE_SECONDS)
    const beyond = result('ed', 900, 990, 1000 + LENGTH_TOLERANCE_SECONDS + 0.1)
    expect(
      mapAniSkipSegments({ found: true, results: [at, beyond] }, 1000).map(
        (s) => s.kind
      )
    ).toEqual(['Opening'])
  })

  it('merges mixed-op into Opening and keeps the closest cut per kind', () => {
    const segments = mapAniSkipSegments(
      {
        found: true,
        results: [
          result('mixed-op', 50, 140, 1003),
          result('op', 5, 95, 1000.5),
        ],
      },
      1000
    )
    expect(segments).toEqual([
      { kind: 'Opening', startSeconds: 5, endSeconds: 95 },
    ])
  })

  it('maps recap and ignores unknown skip types', () => {
    const segments = mapAniSkipSegments(
      {
        found: true,
        results: [
          result('recap', 0, 30, 1000),
          result('title-card', 40, 45, 1000),
        ],
      },
      1000
    )
    expect(segments).toEqual([
      { kind: 'Recap', startSeconds: 0, endSeconds: 30 },
    ])
  })

  it('returns nothing when not found or when an interval is empty', () => {
    expect(mapAniSkipSegments({ found: false }, 1000)).toEqual([])
    expect(
      mapAniSkipSegments(
        { found: true, results: [result('op', 50, 50, 1000)] },
        1000
      )
    ).toEqual([])
  })

  describe.each([
    ['op', 'mixed-op', 'Opening'],
    ['ed', 'mixed-ed', 'Ending'],
  ])('%s against %s', (full, mixed, kind) => {
    const map = (...results: ReturnType<typeof result>[]) =>
      mapAniSkipSegments({ found: true, results }, 1420)

    it('never lets a closer mixed entry replace the full one', () => {
      const short = result(mixed, 0.5, 17.1, 1420)
      const whole = result(full, 102.1, 191.8, 1424)
      const expected = [{ kind, startSeconds: 102.1, endSeconds: 191.8 }]
      expect(map(short, whole)).toEqual(expected)
      expect(map(whole, short)).toEqual(expected)
    })

    it('prefers the full one over a long mixed entry too', () => {
      expect(
        map(result(mixed, 200, 290, 1420), result(full, 100, 190, 1425))
      ).toEqual([{ kind, startSeconds: 100, endSeconds: 190 }])
    })

    it('drops a mixed entry alone under 60 s', () => {
      expect(map(result(mixed, 0, 17, 1420))).toEqual([])
    })

    it('keeps a mixed entry alone of 60 s or more', () => {
      expect(map(result(mixed, 100, 190, 1420))).toEqual([
        { kind, startSeconds: 100, endSeconds: 190 },
      ])
      expect(map(result(mixed, 100, 160, 1420))).toHaveLength(1)
    })

    it('ignores a short mixed entry closer than a long one', () => {
      expect(
        map(result(mixed, 0, 17, 1420), result(mixed, 100, 190, 1423))
      ).toEqual([{ kind, startSeconds: 100, endSeconds: 190 }])
    })

    it('keeps the closest cut among full entries', () => {
      expect(
        map(result(full, 200, 290, 1424), result(full, 100, 190, 1421))
      ).toEqual([{ kind, startSeconds: 100, endSeconds: 190 }])
    })
  })
})
