/**
 * "Coming soon" copy and cache window of an unreleased episode (S2).
 *
 * @module domains/anime/__tests__/utils/episode-release-label
 */
import { describe, expect, it } from 'vitest'
import {
  comingSoonLabel,
  releaseCacheControl,
} from '@anime/utils/episode-release'

const release = {
  airsAt: '2026-12-27T14:00:00.000Z',
  isEstimated: false,
  isDayKnown: true,
  isTimeKnown: true,
}
const now = Date.parse('2026-12-26T12:00:00Z')
const date = (change: Partial<typeof release> = {}, timeZone = 'Asia/Tokyo') =>
  comingSoonLabel({ ...release, ...change }, { timeZone, now }).date

describe('comingSoonLabel', () => {
  it('shows day and hour in the given zone', () => {
    expect(date()).toBe('Sun 27 Dec, 23:00')
    expect(date({}, 'America/Bogota')).toBe('Sun 27 Dec, 09:00')
  })

  it("keeps Japan's date without a zone shift when the hour is unknown", () => {
    const change = { airsAt: '2026-12-26T15:00:00.000Z', isTimeKnown: false }
    expect(date(change, 'America/Bogota')).toBe('Sun 27 Dec')
  })

  it('never reads an estimate as confirmed', () => {
    const change = { airsAt: '2027-01-03T07:30:00.000Z', isEstimated: true }
    expect(date(change)).toBe('Expected 3 Jan 2027')
  })

  it('adds the year when it is not the current one', () => {
    expect(date({ airsAt: '2027-04-04T07:30:00.000Z' })).toBe(
      'Sun 4 Apr 2027, 16:30'
    )
  })

  it.each([
    ['2027-03-31T15:00:00.000Z', 'Apr 2027 (day TBA)'],
    ['2026-12-31T15:00:00.000Z', '2027 (date TBA)'],
  ])('reads an unconfirmed premiere day (%s)', (airsAt, expected) => {
    expect(date({ airsAt, isDayKnown: false })).toBe(expected)
  })

  it('has no date text without a date', () => {
    expect(comingSoonLabel(null, { timeZone: 'UTC', now })).toEqual({
      status: 'Coming soon',
    })
  })
})

describe('releaseCacheControl', () => {
  const at = (seconds: number, change = {}) => ({
    ...release,
    airsAt: new Date(now + seconds * 1000).toISOString(),
    ...change,
  })

  it('limits the edge to the seconds left, without stale serving', () => {
    expect(releaseCacheControl([null, at(9000), at(1200)], now)).toBe(
      'public, max-age=60, s-maxage=1200'
    )
    expect(releaseCacheControl([at(50_000)], now)).toBe(
      'public, max-age=60, s-maxage=3600'
    )
  })

  it('drops stale serving for a release a day-long copy would outlive', () => {
    expect(releaseCacheControl([at(100_000)], now)).toBe(
      'public, max-age=60, s-maxage=3600'
    )
  })

  it('never goes under 30 seconds', () => {
    expect(releaseCacheControl([at(5)], now)).toBe(
      'public, max-age=30, s-maxage=30'
    )
  })

  it.each([
    ['nothing pending', [null, at(-60)]],
    ['beyond the cache window', [at(200_000)]],
    ['an unconfirmed day', [at(600, { isDayKnown: false })]],
  ])('leaves the default with %s', (_name, releases) => {
    expect(releaseCacheControl(releases, now)).toBeUndefined()
  })

  it('never shares a signed-in response', () => {
    expect(releaseCacheControl([at(600)], now, true)).toBe('private, no-cache')
  })
})
