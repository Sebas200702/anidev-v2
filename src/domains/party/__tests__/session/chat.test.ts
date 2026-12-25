/**
 * @module domains/party/__tests__/session/chat.test
 */
import type { PartyChatMessage } from '@party/schemas'
import { feedEvent } from '@party/session/feed'
import { reduceEvent } from '@party/session/reduce'
import { adderOf, canSay } from '@party/session/selectors'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import type { PartySessionState } from '@party/session/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createItem, createMember, createRoom } from './support'

const createMessage = (id: string, userId = 'noa'): PartyChatMessage => ({
  id,
  userId,
  name: userId.toUpperCase(),
  avatar: null,
  text: id,
  sentAt: 1,
})
const say = (state: PartySessionState, id: string, userId?: string) =>
  reduceEvent(state, {
    type: 'chat',
    data: { action: 'message', message: createMessage(id, userId) },
  })

describe('chat events', () => {
  it('counts what others said while the chat was closed, once each', () => {
    const next = say(say(say(createRoom(), 'a'), 'a'), 'mine', 'me')
    expect(next.messages.map(({ id }) => id)).toEqual(['a', 'mine'])
    expect(next.unread).toBe(1)
    expect(say(createRoom({ isChatOpen: true }), 'a').unread).toBe(0)
  })

  it('starts over from the snapshot', () => {
    const next = reduceEvent(say(createRoom(), 'a'), {
      type: 'chat',
      data: { action: 'snapshot', messages: [createMessage('b')] },
    })
    expect(next.messages.map(({ id }) => id)).toEqual(['b'])
  })

  it('follows the host picking and muting', () => {
    const picked = createRoom({ chatMode: 'picked' })
    expect(canSay(picked)).toBe(false)
    const allowed = reduceEvent(picked, {
      type: 'members',
      data: { action: 'chat', userId: 'me', canChat: true },
    })
    expect(canSay(allowed)).toBe(true)
  })
})

describe('adderOf', () => {
  const adder = { name: 'Old name', avatar: null }
  const room = createRoom({
    items: { a: createItem('a', { addedBy: 'noa', adder }) },
  })

  it('shows the person as they are now', () => {
    expect(adderOf(room, 'a')?.name).toBe('NOA')
  })

  it('still says who after they leave', () => {
    const gone = { ...room, members: [createMember('me')] }
    expect(adderOf(gone, 'a')).toEqual(adder)
    expect(adderOf(createRoom(), 'a')).toBeUndefined()
  })
})

describe('a message as a passing line', () => {
  const said = (userId: string) => ({
    id: `m-${userId}`,
    userId,
    name: userId,
    avatar: null,
    text: 'wait, look',
    sentAt: 1,
  })
  beforeEach(() => partySessionStore.setState(createRoom()))
  afterEach(() => partySessionStore.setState(NO_SESSION))

  it('shows what others write, once', () => {
    const event = {
      type: 'chat' as const,
      data: { action: 'message' as const, message: said('noa') },
    }
    feedEvent(event)
    feedEvent(event)
    expect(partySessionStore.getState().notices).toMatchObject([
      { message: { text: 'wait, look', name: 'noa' } },
    ])
  })

  it("does not repeat one's own", () => {
    feedEvent({
      type: 'chat',
      data: { action: 'message', message: said('me') },
    })
    expect(partySessionStore.getState().notices).toEqual([])
  })
})
