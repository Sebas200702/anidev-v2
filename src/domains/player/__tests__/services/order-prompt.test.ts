import { offerOrder } from '@player/services/order-prompt'
import { canAdvanceByItself } from '@player/services/coordinator/auto-advance'
import { DEFAULT_PREFS } from '@player/constants'
import { createQueueState } from '@player/services/queue/helpers'
import type { MediaItem, QueueState } from '@player/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const toaster = vi.hoisted(() => ({ toast: vi.fn(), dismissToast: vi.fn() }))
vi.mock('@components/toaster', () => toaster)

const item = (uid: string, over: Record<string, unknown>) =>
  ({
    uid,
    title: uid,
    transition: { autoAdvance: true },
    ...over,
  }) as unknown as MediaItem
const song = item('song', { kind: 'music' })
const episode = (uid: string, malId: number, origin?: string) =>
  item(uid, { kind: 'episode', origin, payload: { malId } })
const queueOf = (first: MediaItem, second: MediaItem): QueueState => ({
  ...createQueueState(),
  items: { [first.uid]: first, [second.uid]: second },
  order: [first.uid, second.uid],
  playOrder: [first.uid, second.uid],
  cursor: 0,
})
const goesOn = (first: MediaItem, second: MediaItem) =>
  canAdvanceByItself(first, DEFAULT_PREFS, queueOf(first, second))

describe('going on with the order once the queue is done', () => {
  beforeEach(() => vi.clearAllMocks())

  it('waits for the viewer before leaving their queue for the series', () => {
    expect(goesOn(song, episode('four', 1, 'auto'))).toBe(false)
    expect(goesOn(episode('other', 2), episode('four', 1, 'auto'))).toBe(false)
  })

  it('goes on by itself inside one series or to something queued', () => {
    const three = episode('three', 1)
    expect(goesOn(three, episode('four', 1, 'auto'))).toBe(true)
    expect(goesOn(song, episode('four', 1, 'user'))).toBe(true)
  })

  it('asks with a button that plays the next in order', () => {
    const next = episode('four', 1, 'auto')
    const send = vi.fn()
    let change: (state: unknown) => void = () => {}
    const store = {
      getState: () => ({ queue: queueOf(song, next) }),
      subscribe: (listener: typeof change) => {
        change = listener
        return () => {}
      },
    }
    offerOrder({ store, send } as never, song)
    const shown = toaster.toast.mock.calls[0]?.[0]
    shown.action.run()
    expect(send).toHaveBeenCalledWith({ type: 'next', reason: 'ended' })
    change({ playback: { uid: 'four', status: 'loading' } })
    expect(toaster.dismissToast).toHaveBeenCalledWith(shown.id)
  })
})
