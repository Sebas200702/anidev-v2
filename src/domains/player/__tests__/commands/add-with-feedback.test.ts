/**
 * Queue add toasts and their Undo (T1, S5).
 *
 * @module domains/player/__tests__/commands/add-with-feedback
 */
import { dispatch, resetTransport } from '@player/commands'
import { addWithFeedback } from '@player/commands/add-with-feedback'
import { NO_ROOM, roomSessionStore } from '@player/services/room-state'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

const order = () => playerStore.getState().queue.order
const add = (...uids: string[]) => addWithFeedback(uids.map(makeItem))

beforeEach(() => {
  vi.clearAllMocks()
  resetTransport()
  playerStore.setState(createInitialState(), true)
  dispatch({ type: 'enqueue', item: makeItem('now') })
})
afterEach(() => roomSessionStore.setState(NO_ROOM))

describe('addWithFeedback', () => {
  it('names a single item, with artwork and Undo', () => {
    addWithFeedback([{ ...makeItem('a'), artworkUrl: '/a.webp' }])
    expect(lastToast()).toMatchObject({
      kind: 'added',
      title: 'a added to the queue',
      image: '/a.webp',
      action: { label: 'Undo' },
    })
  })

  it('counts a bulk add by kind', () => {
    add('a', 'b', 'c')
    expect(lastToast().title).toBe('3 songs added to the queue')
  })

  it('takes out exactly what it added, not what came later', async () => {
    add('a', 'b')
    dispatch({ type: 'enqueue', item: makeItem('later') })
    await pressAction()
    expect(order()).toEqual(['now', 'later'])
  })

  it('leaves an added entry that is already playing', async () => {
    add('a', 'b')
    dispatch({ type: 'jumpTo', uid: 'a' })
    await pressAction()
    expect(order()).toEqual(['now', 'a'])
  })

  it('says when it was already queued, with nothing to undo', () => {
    add('now')
    expect(lastToast()).toMatchObject({
      kind: 'info',
      title: 'Already in the queue',
      detail: 'now',
    })
    expect(lastToast().action).toBeUndefined()
  })
})

describe('addWithFeedback in a room', () => {
  const undo = vi.fn()
  const roomAdd = vi.fn()
  const enter = (result: object) => {
    roomAdd.mockResolvedValue(result)
    roomSessionStore.setState({ room: { add: roomAdd } as never })
  }

  it('says added once the room has it, with its Undo', async () => {
    enter({ outcome: 'added', undo })
    add('a', 'b')
    expect(toasts()).toEqual([])
    await vi.waitFor(() => expect(toasts()).toHaveLength(1))
    expect(lastToast()).toMatchObject({
      kind: 'added',
      title: '2 songs added to the queue',
    })
    await pressAction()
    expect(undo).toHaveBeenCalledOnce()
    expect(order()).toEqual(['now'])
  })

  it.each([
    ['asked', 'info', 'Asked to add a'],
    ['blocked', 'info', 'You cannot add to this room’s queue'],
    ['failed', 'error', 'Could not reach the room'],
  ])('says %s', async (outcome, kind, title) => {
    enter({ outcome })
    add('a')
    await vi.waitFor(() => expect(toasts()).toHaveLength(1))
    expect(lastToast()).toMatchObject({ kind, title })
  })

  it('retries a failed add', async () => {
    enter({ outcome: 'failed' })
    add('a')
    await vi.waitFor(() => expect(toasts()).toHaveLength(1))
    await pressAction()
    expect(roomAdd).toHaveBeenCalledTimes(2)
  })

  it('does not send what the room already has', () => {
    enter({ outcome: 'added' })
    add('now')
    expect(roomAdd).not.toHaveBeenCalled()
    expect(lastToast()).toMatchObject({ title: 'Already in the queue' })
  })
})
