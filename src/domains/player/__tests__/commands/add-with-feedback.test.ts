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
import { lastToast, pressAction } from '@player/__tests__/helpers/feedback'
import { makeItem } from '@player/__tests__/helpers/queue'

vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

const order = () => playerStore.getState().queue.order
const add = (...uids: string[]) =>
  addWithFeedback(uids.map(makeItem), { roomText: (n) => `Added ${n}` })

beforeEach(() => {
  vi.clearAllMocks()
  resetTransport()
  playerStore.setState(createInitialState(), true)
  dispatch({ type: 'enqueue', item: makeItem('now') })
})
afterEach(() => roomSessionStore.setState(NO_ROOM))

describe('addWithFeedback', () => {
  it('names a single item, with artwork and Undo', () => {
    addWithFeedback([{ ...makeItem('a'), artworkUrl: '/a.webp' }], {
      roomText: () => '',
    })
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

  it('keeps the caller text and offers no Undo inside a room', () => {
    roomSessionStore.setState({ room: { href: '/party/A' } as never })
    add('a')
    expect(lastToast()).toMatchObject({ title: 'Added 1' })
    expect(lastToast().action).toBeUndefined()
  })
})
