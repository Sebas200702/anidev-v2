import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  room: { findWithSecretByCode: vi.fn() },
  member: { join: vi.fn(), findRole: vi.fn(), touch: vi.fn() },
  throttle: {
    checkRoom: vi.fn(),
    registerAttempt: vi.fn(),
    recordRoomFailure: vi.fn(),
    reset: vi.fn(),
  },
  verify: vi.fn(),
}))

vi.mock('@party/repositories/room', () => ({ roomRepository: mocks.room }))
vi.mock('@party/repositories/member', () => ({
  memberRepository: mocks.member,
  memberAdminRepository: { wasRemoved: async () => false },
}))
vi.mock('@party/services/preview', () => ({ previewRooms: vi.fn() }))
vi.mock('@party/cache/join-throttle', () => ({ joinThrottle: mocks.throttle }))
vi.mock('@party/cache/playback-state', () => ({ playbackStateStore: {} }))
vi.mock('@party/cache/queue-state', () => ({ queueStateStore: {} }))
vi.mock('@party/events', () => ({ publishPartyEvent: vi.fn() }))
vi.mock('@party/utils/room-password', () => ({
  hashRoomPassword: vi.fn(),
  verifyRoomPassword: mocks.verify,
}))
vi.mock('@party/services/sweeper', () => ({ ensurePartySweeper: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { partyRoomService } from '@party/services/room'

const CODE = 'ABCD2345'
const room = {
  id: 7,
  code: CODE,
  ownerId: 'host',
  name: 'Room',
  accessType: 'password',
  isActive: true,
  revision: 0,
  createdAt: new Date(0),
  passwordHash: 'h',
}
const open = { blocked: false, retryAfter: 0, attempts: 1 }

beforeEach(() => {
  for (const group of [mocks.member, mocks.throttle]) {
    for (const fn of Object.values(group)) fn.mockReset()
  }
  mocks.verify.mockReset()
  mocks.room.findWithSecretByCode.mockResolvedValue(room)
  mocks.member.findRole.mockResolvedValue(undefined)
  mocks.member.join.mockResolvedValue({ role: 'listener', isNew: false })
  mocks.throttle.checkRoom.mockResolvedValue(open)
  mocks.throttle.registerAttempt.mockResolvedValue(open)
})

describe('join throttle on password rooms', () => {
  it('429s with the retry delay once the user ran out of attempts, without verifying', async () => {
    mocks.throttle.registerAttempt.mockResolvedValue({
      blocked: true,
      retryAfter: 600,
      attempts: 6,
    })

    await expect(
      partyRoomService.join('u', CODE, 'whatever-pass')
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 600 })
    expect(mocks.verify).not.toHaveBeenCalled()
    expect(mocks.member.join).not.toHaveBeenCalled()
  })

  it('429s a user who already failed while the room itself is locked', async () => {
    mocks.throttle.registerAttempt.mockResolvedValue({
      blocked: false,
      retryAfter: 0,
      attempts: 2,
    })
    mocks.throttle.checkRoom.mockResolvedValue({
      blocked: true,
      retryAfter: 90,
    })

    await expect(
      partyRoomService.join('u', CODE, 'whatever-pass')
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 90 })
    expect(mocks.verify).not.toHaveBeenCalled()
  })

  it('lets a user with no earlier failure join even while the room cap is hit', async () => {
    mocks.throttle.checkRoom.mockResolvedValue({
      blocked: true,
      retryAfter: 90,
    })
    mocks.verify.mockResolvedValue(true)

    const result = await partyRoomService.join('fresh', CODE, 'right-pass')

    expect(result.role).toBe('listener')
  })

  it('counts a wrong password against the room and stays a 403', async () => {
    mocks.verify.mockResolvedValue(false)

    await expect(
      partyRoomService.join('u', CODE, 'wrong-pass')
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })
    expect(mocks.throttle.recordRoomFailure).toHaveBeenCalledWith(CODE)
    expect(mocks.throttle.reset).not.toHaveBeenCalled()
  })

  it('joins with the right password and clears the user counter', async () => {
    mocks.verify.mockResolvedValue(true)

    const result = await partyRoomService.join('u', CODE, 'right-pass')

    expect(result.role).toBe('listener')
    expect(mocks.throttle.reset).toHaveBeenCalledWith(CODE, 'u')
    expect(mocks.throttle.recordRoomFailure).not.toHaveBeenCalled()
  })

  it('lets an existing member rejoin without touching the throttle', async () => {
    mocks.member.findRole.mockResolvedValue('dj')
    mocks.member.join.mockResolvedValue({ role: 'dj', isNew: false })

    await partyRoomService.join('u', CODE)

    expect(mocks.throttle.checkRoom).not.toHaveBeenCalled()
    expect(mocks.throttle.registerAttempt).not.toHaveBeenCalled()
  })
})
