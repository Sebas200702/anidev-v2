import {
  parseReceiverMessage,
  senderMessage,
  type TvQueue,
} from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import { createHandover } from '@player/cast/tv-link/handover'
import { pageTvQueue } from '@player/cast/tv-link/queue'
import type { TvLinkDeps } from '@player/cast/tv-link'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('handover', () => {
  const setup = () => {
    let playing = 'e1'
    const send = vi.fn(async () => true)
    const jumpTo = vi.fn((uid: string) => {
      playing = uid
    })
    const handover = createHandover(send, {
      queue: () => ({ uid: playing }) as TvQueue,
      playingUid: () => playing,
      jumpTo,
    } as unknown as TvLinkDeps)
    handover.feed()
    return { handover, send, jumpTo, page: (uid: string) => (playing = uid) }
  }

  it('sends the queue with every load and when it changes', () => {
    const { handover, send, page } = setup()
    handover.sendQueue()
    expect(send).toHaveBeenCalledTimes(1)
    page('e2')
    handover.sendQueue()
    handover.feed()
    expect(send).toHaveBeenCalledTimes(3)
  })

  it('jumps to what the TV went on to, without loading it again', () => {
    const { handover, jumpTo } = setup()
    handover.moved('e3')

    expect(jumpTo).toHaveBeenCalledWith('e3')
    expect(handover.isTaken()).toBe(true)
    handover.feed()
    expect(handover.isTaken()).toBe(false)
  })

  it('takes as done the load of an item it was still opening', () => {
    const { handover, jumpTo, page } = setup()
    page('e2')
    handover.moved('e2')

    expect(jumpTo).not.toHaveBeenCalled()
    expect(handover.isTaken()).toBe(true)
  })

  it('loads what the viewer picked after the TV moved', () => {
    const { handover, page } = setup()
    handover.moved('e3')
    page('e9')

    expect(handover.isTaken()).toBe(false)
  })

  it('ignores what the TV already had from this page', () => {
    const { handover, jumpTo } = setup()
    handover.moved('e1')

    expect(jumpTo).not.toHaveBeenCalled()
    expect(handover.isTaken()).toBe(false)
  })

  it('reads the item off the channel', () => {
    expect(parseReceiverMessage({ v: 1, type: 'moved', uid: 'e2' })).toEqual({
      v: 1,
      type: 'moved',
      uid: 'e2',
    })
    expect(parseReceiverMessage({ v: 1, type: 'moved' })).toBeUndefined()
  })
})

describe('the queue the TV is given', () => {
  const initial = playerStore.getState()
  afterEach(() => playerStore.setState(initial, true))

  const base = (uid: string) => ({
    uid,
    resourceId: uid,
    title: uid,
    transition: { crossfadeSeconds: 0, autoAdvance: true },
  })
  const episode = (number: number): MediaItem => ({
    ...base(`e${number}`),
    kind: 'episode',
    artworkUrl: `data:image/png;base64,${'a'.repeat(20)}`,
    payload: { malId: 1, episodeId: `${number}`, number },
  })
  const chapter: MediaItem = {
    ...base('m'),
    kind: 'manga',
    payload: { sourceId: 's', mangaId: 'm', chapterId: 'c', language: 'es' },
  }
  const play = (
    items: MediaItem[],
    cursor: number,
    repeat: 'off' | 'all' | 'one' = 'off'
  ) => {
    const order = items.map(({ uid }) => uid)
    playerStore.setState((state) => ({
      queue: {
        ...state.queue,
        items: Object.fromEntries(items.map((item) => [item.uid, item])),
        order,
        playOrder: order,
        cursor,
        repeat,
      },
    }))
  }
  const uids = () => pageTvQueue([])?.items.map(({ uid }) => uid)

  it('goes from what plays on, without what the TV cannot open', () => {
    play([episode(1), episode(2), chapter, episode(3)], 1)
    expect(uids()).toEqual(['e2', 'e3'])
    expect(pageTvQueue([])?.uid).toBe('e2')
  })

  it('carries the repeat of the player', () => {
    play([episode(1), episode(2), episode(3)], 1, 'all')
    expect(uids()).toEqual(['e2', 'e3', 'e1'])
    play([episode(1), episode(2)], 1, 'one')
    expect(uids()).toEqual(['e2'])
    expect(pageTvQueue([])?.isLoop).toBe(true)
  })

  it('is readable by the receiver, and small enough for the channel', () => {
    play(
      Array.from({ length: 80 }, (_, index) => ({
        ...episode(index),
        title: 'x'.repeat(500),
        subtitle: 'y'.repeat(500),
      })),
      0
    )
    const queue = pageTvQueue(['Audio Japanese'])!
    const message = senderMessage({ type: 'queue', queue })

    expect(queue.items).toHaveLength(50)
    expect(parseSenderMessage(message)).toMatchObject({ type: 'queue' })
    expect(JSON.stringify(message).length).toBeLessThan(60_000)
  })
})
