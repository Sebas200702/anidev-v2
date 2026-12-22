import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  room: { findWithSecretByCode: vi.fn() },
  member: { findRole: vi.fn(), setRole: vi.fn(), list: vi.fn() },
  admin: {
    setOverrides: vi.fn(),
    setCanChat: vi.fn(),
    transferHost: vi.fn(),
    remove: vi.fn(),
  },
  broadcast: vi.fn(),
  take: vi.fn(),
}))
vi.mock('@party/repositories/room', () => ({ roomRepository: mocks.room }))
vi.mock('@party/repositories/member', () => ({
  memberRepository: mocks.member,
  memberAdminRepository: mocks.admin,
}))
vi.mock('@party/services/room/broadcast', () => ({
  broadcast: mocks.broadcast,
}))
vi.mock('@party/cache/ask-throttle', () => ({
  askThrottle: { take: mocks.take },
}))

import { partyAskService } from '@party/services/ask'
import { partyMemberService } from '@party/services/member'

const CODE = 'ABCD2345'
const roles = (map: Record<string, string>) =>
  mocks.member.findRole.mockImplementation(
    async (_room: number, userId: string) => map[userId]
  )

beforeEach(() => {
  vi.clearAllMocks()
  mocks.room.findWithSecretByCode.mockResolvedValue({
    id: 7,
    code: CODE,
    isActive: true,
  })
  roles({ host: 'host', dj: 'dj', noa: 'listener' })
  mocks.member.setRole.mockResolvedValue(true)
  for (const fn of Object.values(mocks.admin)) fn.mockResolvedValue(true)
  mocks.take.mockResolvedValue(true)
})

const announced = () => mocks.broadcast.mock.calls.map((call) => call[1].data)

describe('changes by the host', () => {
  it('sets a role', async () => {
    await partyMemberService.update('host', CODE, 'noa', { role: 'dj' })
    expect(mocks.member.setRole).toHaveBeenCalledWith(7, 'noa', 'dj')
    expect(announced()).toEqual([{ action: 'role', userId: 'noa', role: 'dj' }])
  })

  it('sets one person’s permissions', async () => {
    const overrides = { skip: true }
    await partyMemberService.update('host', CODE, 'noa', { overrides })
    expect(mocks.admin.setOverrides).toHaveBeenCalledWith(7, 'noa', overrides)
    expect(announced()).toEqual([
      { action: 'permissions', userId: 'noa', overrides },
    ])
  })

  it('mutes one person', async () => {
    await partyMemberService.update('host', CODE, 'noa', { canChat: false })
    expect(mocks.admin.setCanChat).toHaveBeenCalledWith(7, 'noa', false)
    expect(announced()).toEqual([
      { action: 'chat', userId: 'noa', canChat: false },
    ])
  })

  it('removes a person, which reaches them as having left', async () => {
    await partyMemberService.remove('host', CODE, 'noa')
    expect(announced()).toEqual([
      { action: 'left', userId: 'noa', isRemoved: true },
    ])
  })

  it('hands the room over', async () => {
    await partyMemberService.makeHost('host', CODE, 'dj')
    expect(mocks.admin.transferHost).toHaveBeenCalledWith(7, 'host', 'dj')
    expect(announced()).toEqual([
      { action: 'host', userId: 'dj', previousHostId: 'host' },
    ])
  })
})

describe('who may not', () => {
  const attempts = (actor: string, target: string) => [
    partyMemberService.update(actor, CODE, target, { role: 'dj' }),
    partyMemberService.update(actor, CODE, target, { overrides: {} }),
    partyMemberService.remove(actor, CODE, target),
    partyMemberService.makeHost(actor, CODE, target),
  ]

  it.each([
    ['a DJ', 'dj', 'noa', 'AUTH_FORBIDDEN'],
    ['a stranger', 'ghost', 'noa', 'AUTH_FORBIDDEN'],
    ['the host on themselves', 'host', 'host', 'AUTH_FORBIDDEN'],
    ['the host on a stranger', 'host', 'ghost', 'PARTY_MEMBER_NOT_FOUND'],
  ])('%s is refused everything', async (_who, actor, target, code) => {
    for (const attempt of attempts(actor, target)) {
      await expect(attempt).rejects.toMatchObject({ code })
    }
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })
})

describe('list', () => {
  it('is for members only', async () => {
    mocks.member.list.mockResolvedValue([])
    await expect(partyMemberService.list('noa', CODE)).resolves.toEqual([])
    await expect(partyMemberService.list('ghost', CODE)).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
    })
  })
})

describe('ask', () => {
  it('tells the room, once per cooldown', async () => {
    await partyAskService.ask('noa', CODE, 'skip')
    expect(mocks.broadcast).toHaveBeenCalledWith(CODE, {
      type: 'ask',
      data: { userId: 'noa', permission: 'skip' },
    })

    mocks.take.mockResolvedValue(false)
    await expect(partyAskService.ask('noa', CODE, 'skip')).rejects.toThrow()
    expect(mocks.broadcast).toHaveBeenCalledTimes(1)
  })

  it('is for members only', async () => {
    await expect(
      partyAskService.ask('ghost', CODE, 'play')
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })
  })
})
