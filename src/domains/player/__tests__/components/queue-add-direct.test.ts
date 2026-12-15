/**
 * Unit tests for the requests the shell adds without asking.
 *
 * @module domains/player/__tests__/components/queue-add-direct
 */
import {
  addRequestNow,
  formatAddedMessage,
} from '@player/components/QueueAddPicker/direct-add'
import { resetTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it } from 'vitest'

const queued = () => {
  const { queue } = playerStore.getState()
  return queue.order.map((uid) => queue.items[uid]?.resourceId)
}

describe('addRequestNow', () => {
  beforeEach(() => {
    resetTransport()
    playerStore.setState(createInitialState(), true)
  })

  it('adds a song, an episode and a chapter at once', () => {
    expect(
      addRequestNow({
        kind: 'music',
        audioUrl: '/media/music/7/audio',
        title: 'Idol',
      })
    ).toBe('Added to queue: Idol')
    addRequestNow({ kind: 'episode', malId: 21, number: 3, animeTitle: 'OP' })
    addRequestNow({
      kind: 'chapter',
      malId: 2,
      chapterId: '118',
      number: 118,
      title: 'Berserk',
      language: 'en',
    })
    expect(queued()).toEqual(['music:7', 'episode:21:3', 'manga:118'])
  })

  it('says when the item was already queued', () => {
    const request = {
      kind: 'episode',
      malId: 21,
      number: 3,
      animeTitle: 'One Piece',
    } as const
    addRequestNow(request)
    expect(addRequestNow(request)).toBe(
      'Already in queue: One Piece · Episode 3'
    )
  })

  it('leaves anime and manga to the picker', () => {
    expect(
      addRequestNow({ kind: 'anime', malId: 1, title: 'X' })
    ).toBeUndefined()
    expect(queued()).toEqual([])
  })
})

describe('formatAddedMessage', () => {
  it('counts episodes and chapters', () => {
    expect(formatAddedMessage(1, 'episode')).toBe('Added 1 episode to queue')
    expect(formatAddedMessage(12, 'chapter')).toBe('Added 12 chapters to queue')
    expect(formatAddedMessage(0, 'episode')).toBe(
      'Those episodes are already in the queue'
    )
  })
})
