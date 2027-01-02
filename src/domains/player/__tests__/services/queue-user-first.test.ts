import { describe, expect, it } from 'vitest'

import { markAuto, purgeStaleContext } from '@player/services/queue'
import { enqueue } from '@player/services/queue/enqueue'
import { setShuffle } from '@player/services/queue/modes'
import type { MediaItem, QueueState } from '@player/types'

const item = (uid: string, kind = 'music') =>
  ({ uid, resourceId: uid, kind }) as unknown as MediaItem
const episode = (uid: string) => markAuto(item(uid, 'episode'))
const empty = {
  items: {},
  order: [],
  playOrder: [],
  cursor: -1,
  history: [],
} as unknown as QueueState
const queueOf = (...list: MediaItem[]) =>
  list.reduce((state, one) => enqueue(state, one), empty)

describe('the automatic row of the queue', () => {
  const playing = queueOf(item('now'), episode('ep4'), episode('ep5'))

  it('waits behind what the viewer adds', () => {
    const next = enqueue(playing, item('song'))

    expect(next.playOrder).toEqual(['now', 'song', 'ep4', 'ep5'])
    expect(next.order).toEqual(['now', 'song', 'ep4', 'ep5'])
  })

  it('leaves the viewer row in the order it was added', () => {
    const next = enqueue(enqueue(playing, item('song')), item('chapter'))

    expect(next.playOrder).toEqual(['now', 'song', 'chapter', 'ep4', 'ep5'])
  })

  it('grows at its own end', () => {
    const next = enqueue(enqueue(playing, item('song')), episode('ep6'))

    expect(next.playOrder).toEqual(['now', 'song', 'ep4', 'ep5', 'ep6'])
  })

  it('is never shuffled', () => {
    const mixed = enqueue(enqueue(playing, item('a')), item('b'))

    for (let seed = 1; seed < 20; seed += 1)
      expect(setShuffle(mixed, true, seed).playOrder.slice(-2)).toEqual([
        'ep4',
        'ep5',
      ])
  })

  it('is not made of the songs a list queued', () => {
    const list = queueOf(item('now'), markAuto(item('next')))

    expect(enqueue(list, item('song')).playOrder).toEqual([
      'now',
      'next',
      'song',
    ])
  })
})

describe('the automatic row while other things play', () => {
  const ofAnime = (uid: string, malId: number, origin?: string) =>
    ({
      uid,
      resourceId: uid,
      kind: 'episode',
      origin,
      payload: { malId },
    }) as unknown as MediaItem
  const row = queueOf(
    ofAnime('ep3', 1),
    item('song'),
    ofAnime('ep4', 1, 'auto')
  )
  const at = (state: QueueState, uid: string): QueueState => ({
    ...state,
    cursor: state.playOrder.indexOf(uid),
    history: [],
  })

  it('survives a song', () => {
    const next = purgeStaleContext(at(row, 'song'), 'ep3')

    expect(next.playOrder).toEqual(['song', 'ep4'])
  })

  it('gives way to another series', () => {
    const other = enqueue(row, ofAnime('other', 2))
    const next = purgeStaleContext(at(other, 'other'), 'ep3')

    expect(next.playOrder).toEqual(['song', 'other'])
  })
})
