/**
 * Release rule of an episode (`episode-release-gate` S3, S4).
 *
 * @module domains/anime/__tests__/utils/episode-release
 */
import { describe, expect, it } from 'vitest'
import {
  type DatedEpisode,
  type EpisodeReleaseFacts,
  isReleased,
  resolveEpisodeRelease,
} from '@anime/utils/episode-release'

const airing: EpisodeReleaseFacts = {
  status: 'Currently Airing',
  broadcastDay: 'Sundays',
  broadcastTime: '16:30',
  airedFrom: '2026-10-04',
  airedTo: null,
}
const upcoming: EpisodeReleaseFacts = {
  ...airing,
  status: 'Not yet aired',
  airedFrom: '2027-04-04',
}
const resolve = (
  number: number,
  aired: string | null = null,
  facts = airing,
  dated: DatedEpisode[] = []
) => resolveEpisodeRelease(facts, dated, { number, aired })

const at = (airsAt: string, isEstimated = false, isDayKnown = true) => ({
  airsAt,
  isEstimated,
  isDayKnown,
})

describe('resolveEpisodeRelease: own date', () => {
  it('uses the broadcast hour in Japan', () => {
    expect(resolve(12, '2026-12-27')).toEqual(at('2026-12-27T07:30:00.000Z'))
  })

  it('uses 00:00 JST when the hour is unknown', () => {
    const facts = { ...airing, broadcastTime: null }
    expect(resolve(12, '2026-12-27', facts)).toEqual(
      at('2026-12-26T15:00:00.000Z')
    )
  })

  it('releases a finished anime dated over 60 days past its end', () => {
    const facts = {
      ...airing,
      status: 'Finished Airing',
      airedTo: '1943-04-15',
    }
    expect(resolve(1, '2027-01-01', facts)).toBeNull()
    expect(resolve(1, '1943-06-14', facts)).not.toBeNull()
    expect(resolve(1, '1943-06-15', facts)).toBeNull()
  })

  it('treats a malformed date as no date', () => {
    const facts = { ...airing, status: 'Finished Airing' }
    expect(resolve(1, 'Apr 1999', facts)).toBeNull()
  })
})

describe('resolveEpisodeRelease: not started', () => {
  it('dates every episode at the premiere', () => {
    expect(resolve(3, null, upcoming)).toEqual(at('2027-04-04T07:30:00.000Z'))
  })

  it('is unreleased without a date when there is no premiere', () => {
    const release = resolve(1, null, { ...upcoming, airedFrom: null })
    expect(release).toEqual({
      airsAt: null,
      isEstimated: false,
      isDayKnown: false,
    })
    expect(isReleased(release, Date.parse('2099-01-01'))).toBe(false)
  })

  it('flags an unconfirmed premiere day', () => {
    const facts = { ...upcoming, broadcastDay: null, airedFrom: '2027-04-01' }
    expect(resolve(1, null, facts)?.isDayKnown).toBe(false)
  })
})

describe('resolveEpisodeRelease: airing, no own date', () => {
  const last = [{ number: 11, aired: '2026-12-20' }]

  it('estimates weeks after the last dated episode', () => {
    expect(resolve(13, null, airing, last)).toEqual(
      at('2027-01-03T07:30:00.000Z', true)
    )
  })

  it('estimates from the premiere when nothing is dated', () => {
    expect(resolve(14)).toEqual(at('2027-01-03T07:30:00.000Z', true))
  })

  it('releases an undated episode below the last dated one', () => {
    const past = [{ number: 11, aired: '2026-12-20' }]
    const release = resolve(9, null, airing, past)
    expect(isReleased(release, Date.parse('2026-12-26'))).toBe(true)
  })

  it('counts from the nearest dated episode below, even a future one', () => {
    const dated = [...last, { number: 13, aired: '2027-02-07' }]
    expect(resolve(14, null, airing, dated)).toEqual(
      at('2027-02-14T07:30:00.000Z', true)
    )
  })

  it('never estimates later than a higher dated episode', () => {
    const dated = [...last, { number: 13, aired: '2026-12-22' }]
    expect(resolve(12, null, airing, dated)).toEqual(
      at('2026-12-22T07:30:00.000Z', true)
    )
  })

  it('keeps an undated episode before a future one locked', () => {
    const dated = [...last, { number: 13, aired: '2027-02-07' }]
    expect(resolve(12, null, airing, dated)).toEqual(
      at('2026-12-27T07:30:00.000Z', true)
    )
  })
})

describe('resolveEpisodeRelease: everything else is released', () => {
  it.each([
    ['finished', { ...airing, status: 'Finished Airing' }],
    ['unknown broadcast day', { ...airing, broadcastDay: 'Unknown' }],
    ['unknown status', { ...airing, status: null }],
    ['no premiere and nothing dated', { ...airing, airedFrom: null }],
  ])('%s', (_name, facts) => {
    expect(resolve(20, null, facts)).toBeNull()
  })
})

describe('isReleased', () => {
  const release = at('2026-12-27T07:30:00.000Z')
  const instant = Date.parse(release.airsAt)

  it('unlocks at the exact instant', () => {
    expect(isReleased(release, instant - 1)).toBe(false)
    expect(isReleased(release, instant)).toBe(true)
  })

  it('has no restriction without a release', () => {
    expect(isReleased(null, 0)).toBe(true)
  })
})
