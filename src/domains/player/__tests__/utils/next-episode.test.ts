/**
 * Unit tests for the next-episode enqueue rule (E14).
 *
 * @module domains/player/__tests__/utils
 */
import { describe, expect, it } from 'vitest'
import {
  createNextEpisodeItem,
  getQueuedNextEpisode,
  pickNextEpisodeToEnqueue,
} from '@player/utils/next-episode'
import type { EpisodeItem } from '@player/types'

const current: EpisodeItem = {
  uid: 'episode:52991:3',
  kind: 'episode',
  resourceId: 'episode:52991:3',
  title: 'Episodio 3',
  subtitle: 'Sousou no Frieren',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  context: { kind: 'anime', id: '52991' },
  payload: { malId: 52991, episodeId: '9', number: 3 },
}
const links = { nextHref: '/anime/52991/episode/4', nextNumber: 4 }
const input = (over: Record<string, unknown> = {}) => ({
  isEnabled: true,
  current,
  links: { ...links, nextTitle: 'La magia de matar', nextImageUrl: '/i.jpg' },
  order: [current.uid],
  ...over,
})

describe('createNextEpisodeItem', () => {
  it('builds the next episode of the same anime from the page data', () => {
    expect(createNextEpisodeItem(current, 4, 'La magia', '/i.jpg')).toEqual({
      uid: 'episode:52991:4',
      kind: 'episode',
      resourceId: 'episode:52991:4',
      title: 'La magia',
      subtitle: 'Sousou no Frieren',
      artworkUrl: '/i.jpg',
      transition: { crossfadeSeconds: 0, autoAdvance: false },
      context: { kind: 'anime', id: '52991' },
      payload: { malId: 52991, episodeId: '', number: 4 },
    })
  })

  it('falls back to a plain title', () => {
    expect(createNextEpisodeItem(current, 4).title).toBe('Episodio 4')
  })
})

describe('pickNextEpisodeToEnqueue', () => {
  it('returns the next episode when it is not queued yet', () => {
    expect(pickNextEpisodeToEnqueue(input())?.uid).toBe('episode:52991:4')
  })

  it('does nothing when the preference is off', () => {
    expect(
      pickNextEpisodeToEnqueue(input({ isEnabled: false }))
    ).toBeUndefined()
  })

  it('does nothing when there is no next episode or it is not the following one', () => {
    expect(pickNextEpisodeToEnqueue(input({ links: {} }))).toBeUndefined()
    expect(
      pickNextEpisodeToEnqueue(input({ links: { nextNumber: 9 } }))
    ).toBeUndefined()
  })

  it('never queues for a hydrated item of another anime than the page', () => {
    expect(pickNextEpisodeToEnqueue(input({ pageMalId: 1 }))).toBeUndefined()
    expect(pickNextEpisodeToEnqueue(input({ pageMalId: 52991 }))?.uid).toBe(
      'episode:52991:4'
    )
  })

  it('does not queue it twice', () => {
    expect(
      pickNextEpisodeToEnqueue(
        input({ order: [current.uid, 'episode:52991:4'] })
      )
    ).toBeUndefined()
  })

  it('only acts for an episode', () => {
    expect(
      pickNextEpisodeToEnqueue(
        input({ current: { ...current, kind: 'trailer' } })
      )
    ).toBeUndefined()
  })
})

describe('getQueuedNextEpisode', () => {
  const upcoming = (uid: string): EpisodeItem => {
    const [, malId, number] = uid.split(':').map(Number)
    return {
      ...current,
      uid,
      resourceId: uid,
      payload: { malId: malId ?? 0, episodeId: '', number: number ?? 0 },
    }
  }

  it('finds the next episode of the same anime waiting in the queue', () => {
    expect(
      getQueuedNextEpisode(current, [upcoming('episode:52991:4')])?.uid
    ).toBe('episode:52991:4')
  })

  it('ignores other items at the head of the queue', () => {
    expect(getQueuedNextEpisode(current, [])).toBeUndefined()
    expect(
      getQueuedNextEpisode(current, [upcoming('episode:777:4')])
    ).toBeUndefined()
  })
})
