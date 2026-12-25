/**
 * @module domains/party/__tests__/session/asks.test
 */
import { toast } from '@components/toaster'
import { answerAsk, askRoom, feedAsk } from '@party/session/asks'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import type { PartyPermission } from '@party/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMember, createRoom } from './support'

vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

const fetchMock = vi.fn()
const state = () => partySessionStore.getState()
const joinAs = (role: 'dj' | 'listener') =>
  partySessionStore.setState(
    createRoom({
      members: [createMember('me', { role }), createMember('noa')],
    })
  )
const receive = (id: string, userId: string, permission: PartyPermission) =>
  feedAsk({
    action: 'new',
    ask: { id, userId, permissions: [permission], about: { type: 'next' } },
  })
const answered = (id: string, outcome: 'accepted' | 'declined' | 'late') =>
  feedAsk({ action: 'answered', id, answeredBy: 'noa', outcome })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', fetchMock)
  fetchMock
    .mockReset()
    .mockImplementation(async () => new Response(null, { status: 204 }))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  partySessionStore.setState(NO_SESSION)
})

describe('an ask from somebody else', () => {
  it('reaches only who may do it', () => {
    joinAs('dj')
    receive('1', 'noa', 'skip')
    expect(state().asks).toMatchObject([{ userId: 'noa', what: 'skip ahead' }])
    joinAs('listener')
    receive('2', 'noa', 'skip')
    expect(state().asks).toEqual([])
  })

  it('leaves when anyone answers, or after a minute', async () => {
    joinAs('dj')
    receive('1', 'noa', 'skip')
    receive('2', 'noa', 'skip')
    receive('3', 'noa', 'skip')
    answered('1', 'declined')
    await answerAsk('2', true)
    expect(state().asks.map(({ id }) => id)).toEqual(['3'])
    expect(toast).not.toHaveBeenCalled()
    vi.advanceTimersByTime(60_000)
    expect(state().asks).toEqual([])
  })
})

describe('my own ask', () => {
  it('waits on screen until the answer, and says what it was', () => {
    joinAs('listener')
    receive('1', 'me', 'skip')
    expect(state().asked).toMatchObject([{ what: 'skip ahead' }])
    expect(state().asks).toEqual([])
    answered('1', 'accepted')
    expect(state().asked).toEqual([])
    expect(toast).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'NOA said yes' })
    )
  })

  it('is not sent twice while it waits', async () => {
    joinAs('listener')
    receive('1', 'me', 'skip')
    await askRoom({ type: 'next' })
    expect(fetchMock).not.toHaveBeenCalled()
    await askRoom({ type: 'pause' })
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
