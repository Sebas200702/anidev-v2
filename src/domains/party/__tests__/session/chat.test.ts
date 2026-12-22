/**
 * @module domains/party/__tests__/session/chat.test
 */
import type { PartyChatMessage } from '@party/schemas'
import { reduceEvent } from '@party/session/reduce'
import { adderOf, canSay } from '@party/session/selectors'
import type { PartySessionState } from '@party/session/types'
import { describe, expect, it } from 'vitest'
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
