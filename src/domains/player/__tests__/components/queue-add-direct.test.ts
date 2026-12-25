/**
 * Unit tests for the requests the shell adds without asking.
 *
 * @module domains/player/__tests__/components/queue-add-direct
 */
import { addRequestNow } from '@player/components/QueueAddPicker/direct-add'
import { resetTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lastToast } from '@player/__tests__/helpers/feedback'

vi.mock('@components/toaster', () => ({ toast: vi.fn() }))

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
    addRequestNow({
      kind: 'music',
      audioUrl: '/media/music/7/audio',
      title: 'Idol',
    })
    expect(lastToast().title).toBe('Idol added to the queue')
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
    addRequestNow(request)
    expect(lastToast()).toMatchObject({
      title: 'Already in the queue',
      detail: 'One Piece · Episode 3',
    })
  })

  it('leaves anime and manga to the picker', () => {
    addRequestNow({ kind: 'anime', malId: 1, title: 'X' })
    expect(queued()).toEqual([])
  })
})
