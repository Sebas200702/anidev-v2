/**
 * @module domains/party/__tests__/services/chat-service.test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  room: { findWithSecretByCode: vi.fn() },
  member: { findView: vi.fn() },
  append: vi.fn(),
  take: vi.fn(),
  broadcast: vi.fn(),
}))
vi.mock('@party/repositories/room', () => ({ roomRepository: mocks.room }))
vi.mock('@party/repositories/member', () => ({
  memberRepository: mocks.member,
  memberAdminRepository: {},
}))
vi.mock('@party/cache/chat-log', () => ({
  chatLogStore: { append: mocks.append },
}))
vi.mock('@party/cache/burst-throttle', () => ({
  chatThrottle: { take: mocks.take },
}))
vi.mock('@party/services/room/broadcast', () => ({
  broadcast: mocks.broadcast,
}))

import { partyChatService } from '@party/services/chat'

const CODE = 'ABCD2345'
const inRoom = (chatMode: string, member: object | undefined) => {
  mocks.room.findWithSecretByCode.mockResolvedValue({
    id: 7,
    isActive: true,
    chatMode,
  })
  mocks.member.findView.mockResolvedValue(
    member && { name: 'Noa', avatar: null, canChat: null, ...member }
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.take.mockResolvedValue(true)
  inRoom('everyone', { role: 'listener' })
})

describe('send', () => {
  it('keeps the message and tells the room, signed by the server', async () => {
    const message = await partyChatService.send('noa', CODE, 'hi')
    expect(message).toMatchObject({ userId: 'noa', name: 'Noa', text: 'hi' })
    expect(mocks.append).toHaveBeenCalledWith(CODE, message)
    expect(mocks.broadcast).toHaveBeenCalledWith(CODE, {
      type: 'chat',
      data: { action: 'message', message },
    })
  })

  it.each([
    ['a stranger', 'everyone', undefined, 'not_a_member'],
    ['the host with the chat off', 'off', { role: 'host' }, 'chat_off'],
    ['who was not picked', 'picked', { role: 'dj' }, 'chat_not_allowed'],
    [
      'who was muted',
      'everyone',
      { role: 'dj', canChat: false },
      'chat_not_allowed',
    ],
  ])('refuses %s', async (_who, mode, member, reason) => {
    inRoom(mode, member)
    await expect(partyChatService.send('x', CODE, 'hi')).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
      details: { reason },
    })
    expect(mocks.append).not.toHaveBeenCalled()
  })

  it('slows down who writes too fast', async () => {
    mocks.take.mockResolvedValue(false)
    await expect(partyChatService.send('x', CODE, 'hi')).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    })
    expect(mocks.append).not.toHaveBeenCalled()
  })
})
