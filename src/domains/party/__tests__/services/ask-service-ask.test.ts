import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const m = vi.hoisted(() => ({
  add: vi.fn(),
  find: vi.fn(),
  claim: vi.fn(),
  take: vi.fn(),
  queueGet: vi.fn(),
  playGet: vi.fn(),
  needed: vi.fn(),
  stamp: vi.fn(),
  resolveActiveRoom: vi.fn(),
  requirePermissions: vi.fn(),
  broadcast: vi.fn(),
  runAsk: vi.fn(),
}))
vi.mock('@party/cache/ask-store', () => ({
  askStore: { add: m.add, find: m.find, claim: m.claim },
}))
vi.mock('@party/cache/burst-throttle', () => ({
  askThrottle: { take: m.take },
}))
vi.mock('@party/cache/queue-state', () => ({
  queueStateStore: { get: m.queueGet },
}))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: { get: m.playGet },
}))
vi.mock('@party/policies/command', () => ({ neededPermissions: m.needed }))
vi.mock('@party/services/command', () => ({ stampItems: m.stamp }))
vi.mock('@party/services/room-access', () => ({
  resolveActiveRoom: m.resolveActiveRoom,
  requirePermissions: m.requirePermissions,
  missingPermission: (permission: string) =>
    Object.assign(new Error('missing'), { permission }),
}))
vi.mock('@party/services/room-broadcast', () => ({ broadcast: m.broadcast }))
vi.mock('@party/services/ask/run', () => ({ runAsk: m.runAsk }))

import type { PartyCommand } from '@party/schemas'
import { partyAskService } from '@party/services/ask'

const room = { id: 3, rolePermissions: {} }
const skip = { type: 'next' } as PartyCommand

beforeEach(() => {
  vi.resetAllMocks()
  m.resolveActiveRoom.mockResolvedValue(room)
  m.requirePermissions.mockResolvedValue({ skip: 'ask' })
  m.queueGet.mockResolvedValue({ items: {}, order: [] })
  m.playGet.mockResolvedValue({ uid: 'x1' })
  m.needed.mockReturnValue(['skip'])
  m.take.mockResolvedValue(true)
  m.stamp.mockImplementation(async (command: PartyCommand) => command)
})

describe('partyAskService.ask', () => {
  it('stores the ask with what played and tells the room', async () => {
    const { id } = await partyAskService.ask('u1', 'ROOM', skip)
    expect(m.add).toHaveBeenCalledWith('ROOM', {
      id,
      userId: 'u1',
      permissions: ['skip'],
      command: skip,
      uid: 'x1',
    })
    expect(m.broadcast).toHaveBeenCalledWith('ROOM', {
      type: 'ask',
      data: {
        action: 'new',
        ask: {
          id,
          userId: 'u1',
          permissions: ['skip'],
          about: { type: 'next' },
        },
      },
    })
  })

  it('uses a null uid when nothing plays', async () => {
    m.playGet.mockResolvedValue(undefined)
    await partyAskService.ask('u1', 'ROOM', skip)
    expect(m.add.mock.calls[0]?.[1].uid).toBeNull()
  })

  it('refuses when the member may not even ask', async () => {
    m.requirePermissions.mockResolvedValue({ skip: 'block' })
    await expect(partyAskService.ask('u1', 'ROOM', skip)).rejects.toMatchObject(
      { permission: 'skip' }
    )
    expect(m.add).not.toHaveBeenCalled()
  })

  it('rate-limits a burst of asks', async () => {
    m.take.mockResolvedValue(false)
    await expect(partyAskService.ask('u1', 'ROOM', skip)).rejects.toThrow()
    expect(m.add).not.toHaveBeenCalled()
  })
})
