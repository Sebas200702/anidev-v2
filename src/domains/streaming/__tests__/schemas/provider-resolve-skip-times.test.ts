/**
 * Unit tests for the `skipTimes` field of scraped sources.
 *
 * @module domains/streaming/__tests__/schemas/provider-resolve-skip-times
 */
import { describe, expect, it } from 'vitest'
import { parseScrapedSources } from '@streaming/schemas/provider-resolve'

const base = {
  provider: 'hop',
  serverName: null,
  audio: 'sub',
  format: 'hls',
  quality: null,
  src: 'sealed',
  headers: null,
  priority: 10,
  audioLanguage: 'ja',
  hardsubLanguage: null,
}

const segment = (startSeconds: unknown, endSeconds: unknown) => ({
  kind: 'Opening',
  startSeconds,
  endSeconds,
})

const skipTimesOf = (skipTimes: unknown) =>
  parseScrapedSources([{ ...base, skipTimes }])[0]?.skipTimes

describe('parseScrapedSources skipTimes', () => {
  it('keeps valid segments, at the length limits too', () => {
    const skipTimes = [
      segment(0, 20),
      { kind: 'Ending', startSeconds: 1300, endSeconds: 1420 },
    ]
    expect(skipTimesOf(skipTimes)).toEqual(skipTimes)
  })

  it('drops invalid segments one by one', () => {
    const good = segment(100, 190)
    const bad = [
      segment(0, 0),
      segment(200, 100),
      segment(-1, 89),
      segment(0, 19.9),
      segment(0, 120.5),
      segment(Number.NaN, 90),
      segment(0, Number.POSITIVE_INFINITY),
      segment('1', 90),
      { ...good, kind: 'Recap' },
      null,
    ]
    expect(skipTimesOf([...bad, good])).toEqual([good])
  })

  it('never drops the source over bad or missing data', () => {
    for (const skipTimes of [undefined, 'x', 42, {}, [segment(0, 0)]]) {
      const parsed = parseScrapedSources([{ ...base, skipTimes }])
      expect(parsed).toHaveLength(1)
      expect(parsed[0]?.skipTimes).toBeUndefined()
    }
  })
})
