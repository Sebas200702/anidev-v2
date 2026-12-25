/**
 * Closing one's own player: question, toast and Undo (T27, C17).
 *
 * @module domains/player/__tests__/commands/close-player-undo
 */
import { confirmAction } from '@components/confirm'
import { closePlayer, dispatch, resetTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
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

const state = () => playerStore.getState()
const enqueue = (...uids: string[]) =>
  dispatch({ type: 'enqueueMany', items: uids.map(makeItem) })
const seek = (position: number) =>
  playerStore.setState((s) => ({
    playback: {
      ...s.playback,
      status: 'paused',
      positionAt: { position, wallClock: Date.now() },
    },
  }))

beforeEach(() => {
  vi.clearAllMocks()
  resetTransport()
  playerStore.setState(createInitialState(), true)
  vi.mocked(confirmAction).mockResolvedValue('confirm')
})

describe('closing the player', () => {
  it('does not ask when only the current item would go', async () => {
    enqueue('now')
    await closePlayer()
    expect(confirmAction).not.toHaveBeenCalled()
    expect(state().queue.order).toEqual([])
    expect(lastToast()).toMatchObject({
      kind: 'removed',
      title: 'Player closed',
      action: { label: 'Undo' },
    })
  })

  it('asks when something is waiting, and cancel keeps everything', async () => {
    enqueue('now', 'a')
    vi.mocked(confirmAction).mockResolvedValue(null)
    const anchor = {} as HTMLElement
    await closePlayer(anchor)
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({ anchor, body: '1 song is waiting in it.' })
    )
    expect(state().queue.order).toEqual(['now', 'a'])
    expect(toasts()).toEqual([])
  })

  it('asks when there is history to lose', async () => {
    enqueue('now', 'a')
    dispatch({ type: 'next', reason: 'user' })
    await closePlayer()
    expect(confirmAction).toHaveBeenCalledTimes(1)
  })

  it('Undo brings queue, history, item and position back, paused', async () => {
    enqueue('now', 'a', 'b')
    dispatch({ type: 'next', reason: 'user' })
    seek(42)
    const { order, history, cursor } = state().queue
    await closePlayer()
    await pressAction()
    expect(state().queue).toMatchObject({ order, history, cursor })
    expect(state().playback).toMatchObject({
      uid: 'a',
      status: 'paused',
      positionAt: { position: 42 },
    })
  })

  it('Undo keeps what was started since', async () => {
    enqueue('now', 'a')
    await closePlayer()
    enqueue('new')
    await pressAction()
    expect(state().queue.order).toEqual(['new', 'now', 'a'])
    expect(state().playback.uid).toBe('new')
  })
})
