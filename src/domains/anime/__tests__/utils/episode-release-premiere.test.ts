/**
 * Premiere drawn by the anime detail hero.
 *
 * @module domains/anime/__tests__/utils/episode-release-premiere
 */
import { describe, expect, it } from 'vitest'
import {
  releaseCacheControl,
  resolveHeroPremiere,
} from '@anime/utils/episode-release'

const upcoming = { status: 'Not yet aired', airedFrom: '2027-01-15' }
const release = {
  airsAt: '2027-02-01T00:00:00.000Z',
  isEstimated: false,
  isDayKnown: true,
  isTimeKnown: true,
}

describe('resolveHeroPremiere', () => {
  it('takes the release of the episode 1 row', () => {
    const rows = [{ number: 1, release }]

    expect(resolveHeroPremiere(upcoming, rows)).toBe(release)
    expect(resolveHeroPremiere(upcoming, [{ number: 1 }])).toBeNull()
  })

  it.each([null, undefined, [], [{ number: 2, release }]])(
    'dates it from the anime record without that row (%j)',
    (rows) => {
      expect(resolveHeroPremiere(upcoming, rows)?.airsAt).toBe(
        '2027-01-14T15:00:00.000Z'
      )
    }
  )

  it('shortens the page window on a premiere day with no hour', () => {
    const premiere = resolveHeroPremiere(
      { ...upcoming, airedFrom: '2027-01-15T00:00:00+00:00' },
      []
    )
    const now = Date.parse('2027-01-14T14:50:00Z')

    expect(premiere?.isDayKnown).toBe(true)
    expect(releaseCacheControl([premiere], now)).toBe(
      'public, max-age=60, s-maxage=600'
    )
  })

  it('is nothing for an anime that has started', () => {
    const facts = { ...upcoming, status: 'Currently Airing' }

    expect(resolveHeroPremiere(facts, [])).toBeNull()
  })
})
