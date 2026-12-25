// @vitest-environment happy-dom
/**
 * Removing a row, clearing "Up next" and history, with Undo (T24-T26, C16).
 *
 * @module domains/player/__tests__/commands/queue-removal
 */
import { confirmAction } from '@components/confirm'
import { dispatch, resetTransport } from '@player/commands'
import { clearHistory, clearUpNext } from '@player/commands/clear-queue'
import { removeFromQueue } from '@player/commands/remove-from-queue'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  autoQueueSkips,
  isAutoQueueHalted,
} from '@player/utils/auto-queue-skips'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'
import { makeItem } from '@player/__tests__/helpers/queue'

vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const queue = () => playerStore.getState().queue
const enqueue = (...uids: string[]) =>
  dispatch({ type: 'enqueueMany', items: uids.map(makeItem) })

beforeEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
  resetTransport()
  playerStore.setState(createInitialState(), true)
  enqueue('now', 'a', 'b', 'c')
  vi.mocked(confirmAction).mockResolvedValue('confirm')
})

describe('removeFromQueue', () => {
  it('removes without asking and Undo puts it back in place', async () => {
    removeFromQueue('b')
    expect(queue().order).toEqual(['now', 'a', 'c'])
    expect(confirmAction).not.toHaveBeenCalled()
    expect(lastToast()).toMatchObject({
      kind: 'removed',
      title: 'Removed from the queue',
    })
    await pressAction()
    expect(queue().order).toEqual(['now', 'a', 'b', 'c'])
    expect(queue().playOrder).toEqual(['now', 'a', 'b', 'c'])
    expect(autoQueueSkips()).not.toContain('b')
  })

  it('keeps a shuffled queue in both orders', async () => {
    dispatch({ type: 'setShuffle', enabled: true, seed: 3 })
    const { order, playOrder } = queue()
    removeFromQueue(playOrder[2] as string)
    await pressAction()
    expect(queue().order).toEqual(order)
    expect(queue().playOrder).toEqual(playOrder)
  })
})

describe('clearUpNext', () => {
  it('asks by the button, with the real count', async () => {
    const anchor = document.createElement('button')
    await clearUpNext(anchor)
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        anchor,
        body: '3 songs are waiting in it.',
      })
    )
    expect(queue().order).toEqual(['now'])
  })

  it('does nothing when cancelled', async () => {
    vi.mocked(confirmAction).mockResolvedValue(null)
    await clearUpNext()
    expect(queue().order).toEqual(['now', 'a', 'b', 'c'])
    expect(toasts()).toEqual([])
    expect(isAutoQueueHalted('now')).toBe(false)
  })

  it('Undo restores order, auto-fill and what was added since', async () => {
    await clearUpNext()
    expect(isAutoQueueHalted('now')).toBe(true)
    enqueue('new')
    expect(lastToast().title).toBe('Queue cleared')
    await pressAction()
    expect(queue().order).toEqual(['now', 'a', 'b', 'c', 'new'])
    expect(isAutoQueueHalted('now')).toBe(false)
  })
})

describe('clearHistory', () => {
  it('asks, clears and restores the history before newer entries', async () => {
    dispatch({ type: 'next', reason: 'user' })
    dispatch({ type: 'next', reason: 'user' })
    await clearHistory()
    expect(queue().history).toEqual([])
    expect(lastToast().title).toBe('History cleared')
    dispatch({ type: 'next', reason: 'user' })
    await pressAction()
    expect(queue().history).toEqual(['now', 'a', 'b'])
  })
})

it('reports an Undo that would mix media kinds', async () => {
  removeFromQueue('b')
  playerStore.setState((state) => ({
    prefs: {
      ...state.prefs,
      queue: { ...state.prefs.queue, isCombined: false },
    },
  }))
  dispatch({ type: 'clear' })
  dispatch({
    type: 'playNow',
    item: { ...makeItem('ep'), kind: 'episode' } as never,
  })
  await pressAction()
  expect(queue().order).toEqual(['ep'])
  expect(lastToast()).toMatchObject({
    kind: 'error',
    title: 'Could not restore the queue',
  })
})
