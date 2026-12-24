/**
 * What the Previous and Next buttons lead to, from the queue.
 *
 * @module domains/player/__tests__/utils/queue-neighbours
 */
import { getQueueNav } from '@player/components/item-context/queue-nav-model'
import { getNextCardContent } from '@player/components/EpisodeOverlay/next-card-content'
import { createQueueState } from '@player/services/queue'
import type { MediaItem, QueueState } from '@player/types'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'
import { describe, expect, it } from 'vitest'

const transition = { crossfadeSeconds: 0, autoAdvance: true }
const song = (musicId: number): MediaItem => ({
  uid: `s${musicId}`,
  kind: 'music',
  resourceId: `music:${musicId}`,
  title: `Song ${musicId}`,
  subtitle: 'Artist',
  transition,
  payload: { musicId, mode: 'audio' },
})
const episode = (number: number, malId = 7): MediaItem => ({
  uid: `e${malId}:${number}`,
  kind: 'episode',
  resourceId: `episode:${malId}:${number}`,
  title: `Episode ${number}`,
  subtitle: `Anime ${malId}`,
  transition,
  payload: { malId, episodeId: '', number },
})
const queueOf = (
  list: MediaItem[],
  rest: Partial<QueueState> = {}
): QueueState => ({
  ...createQueueState(),
  items: Object.fromEntries(list.map((item) => [item.uid, item])),
  order: list.map(({ uid }) => uid),
  playOrder: list.map(({ uid }) => uid),
  cursor: 0,
  ...rest,
})

describe('getQueueNeighbours', () => {
  it('takes the next item in play order and the last one played', () => {
    const queue = queueOf([song(1), song(2), song(3)], {
      playOrder: ['s1', 's3', 's2'],
      history: ['s2'],
    })
    const { previous, next } = getQueueNeighbours(queue)
    expect(next?.uid).toBe('s3')
    expect(previous?.uid).toBe('s2')
  })

  it('wraps to the first item only under repeat all', () => {
    const last = { cursor: 1 }
    const list = [song(1), song(2)]
    expect(getQueueNeighbours(queueOf(list, last)).next).toBeUndefined()
    const repeating = queueOf(list, { ...last, repeat: 'all' })
    expect(getQueueNeighbours(repeating).next?.uid).toBe('s1')
  })

  it('has none in an empty queue', () => {
    expect(getQueueNeighbours(createQueueState())).toEqual({})
  })
})

describe('getQueueNav', () => {
  it('shows what waits in the queue, of any kind', () => {
    const queue = queueOf([song(1), episode(3)], { history: [] })
    expect(getQueueNav(queue, 'music:1')).toEqual({
      previous: 'none',
      next: {
        label: 'E03 · Next',
        title: 'Anime 7 · Episode 3',
        href: '/anime/7/episode/3',
        imageUrl: undefined,
        aspect: 'video',
        hasSpoilers: true,
      },
    })
  })

  it('names a song with its artist', () => {
    const nav = getQueueNav(queueOf([song(1), song(2)]), 'music:1')
    expect(nav?.next).toMatchObject({
      label: 'Song · Next',
      title: 'Song 2 — Artist',
      href: '/music/2/song-2',
    })
  })

  it('leaves the anime out of its own episodes', () => {
    const nav = getQueueNav(queueOf([episode(1), episode(2)]), 'episode:7:1')
    expect(nav?.next).toMatchObject({ title: 'Episode 2' })
    // The series goes on past the ends of the queue.
    expect(nav?.previous).toBe('page')
  })

  it('keeps the cards of the page for a lone song', () => {
    expect(getQueueNav(queueOf([song(1)]), 'music:1')).toEqual({
      previous: 'page',
      next: 'page',
    })
  })

  it('says nothing about a page that is not playing', () => {
    expect(getQueueNav(queueOf([song(1), song(2)]), 'music:9')).toBeUndefined()
  })
})

describe('getNextCardContent', () => {
  const links = { nextNumber: 2, nextTitle: 'Two', nextImageUrl: '/two.webp' }

  it('uses the page data for the episode it knows', () => {
    const known = { number: 2, title: 'Two', imageUrl: '/two.webp' }
    expect(getNextCardContent(links, episode(2))).toEqual(known)
    expect(getNextCardContent(links, undefined)).toEqual(known)
  })

  it('announces the song that waits instead', () => {
    expect(getNextCardContent(links, song(5))).toMatchObject({
      number: undefined,
      title: 'Song 5',
    })
  })
})
