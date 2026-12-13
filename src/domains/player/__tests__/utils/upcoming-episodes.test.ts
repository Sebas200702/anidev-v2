/**
 * Unit tests for the upcoming-episodes queue rule.
 *
 * @module domains/player/__tests__/utils/upcoming-episodes
 */
import type { EpisodeItem } from '@player/types'
import {
  pickUpcomingEpisodesToEnqueue,
  readUpcomingEpisodes,
} from '@player/utils/next-episode'
import { describe, expect, it } from 'vitest'

const current: EpisodeItem = {
  uid: 'episode:52991:3',
  kind: 'episode',
  resourceId: 'episode:52991:3',
  title: 'Episode 3',
  subtitle: 'Frieren',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  context: { kind: 'anime', id: '52991' },
  payload: { malId: 52991, episodeId: '', number: 3 },
}
const ep = (number: number) => ({ number, title: `T${number}` })
const pick = (over: Record<string, unknown> = {}) =>
  pickUpcomingEpisodesToEnqueue({
    isEnabled: true,
    current,
    upcoming: [ep(4), ep(5), ep(6)],
    order: [current.uid],
    ...over,
  })

describe('pickUpcomingEpisodesToEnqueue', () => {
  it('returns the following episodes in order', () => {
    expect(pick().map((item) => item.payload.number)).toEqual([4, 5, 6])
    expect(pick()[0]).toMatchObject({
      uid: 'episode:52991:4',
      title: 'T4',
      subtitle: 'Frieren',
    })
  })

  it('sorts input and ignores episodes at or before the current one', () => {
    const list = [ep(6), ep(2), ep(3), ep(4)]
    expect(pick({ upcoming: list }).map((item) => item.payload.number)).toEqual(
      [4, 6]
    )
  })

  it('skips episodes already queued', () => {
    const order = [current.uid, 'episode:52991:5']
    expect(pick({ order }).map((item) => item.payload.number)).toEqual([4, 6])
  })

  it('caps the batch', () => {
    expect(pick({ limit: 2 })).toHaveLength(2)
  })

  it('does nothing when disabled, foreign or not an episode', () => {
    expect(pick({ isEnabled: false })).toEqual([])
    expect(pick({ pageMalId: 1 })).toEqual([])
    expect(pick({ current: undefined })).toEqual([])
    expect(pick({ current: { ...current, kind: 'music' } })).toEqual([])
  })

  it('returns nothing after the last episode', () => {
    expect(pick({ upcoming: [] })).toEqual([])
  })
})

describe('readUpcomingEpisodes', () => {
  it('parses the dock list and drops malformed entries', () => {
    const upcoming = JSON.stringify([
      { n: 4, t: 'A', i: '/a.jpg' },
      { n: 'x' },
      { n: 5 },
    ])
    expect(
      readUpcomingEpisodes({ upcoming } as unknown as DOMStringMap)
    ).toEqual([
      { number: 4, title: 'A', imageUrl: '/a.jpg' },
      { number: 5, title: undefined, imageUrl: undefined },
    ])
  })

  it('survives missing or broken data', () => {
    expect(readUpcomingEpisodes(undefined)).toEqual([])
    expect(readUpcomingEpisodes({ upcoming: '{' } as never)).toEqual([])
  })
})
