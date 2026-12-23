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
const _skip = { type: 'next' } as PartyCommand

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

describe('partyAskService.answer', () => {
  const stored = { id: 'a1', userId: 'u2', permissions: ['skip'], uid: null }
  beforeEach(() => {
    m.requirePermissions.mockResolvedValue({ skip: 'allow' })
    m.find.mockResolvedValue(stored)
    m.claim.mockResolvedValue(true)
    m.runAsk.mockResolvedValue(5)
  })
  const outcomes = () =>
    m.broadcast.mock.calls.map(([, event]) => event.data.outcome)

  it('is gone when the ask expired or somebody else claimed it', async () => {
    m.find.mockResolvedValueOnce(undefined)
    await expect(
      partyAskService.answer('u1', 'ROOM', 'a1', true)
    ).rejects.toMatchObject({ code: 'PARTY_ASK_GONE' })
    m.claim.mockResolvedValueOnce(false)
    await expect(
      partyAskService.answer('u1', 'ROOM', 'a1', true)
    ).rejects.toMatchObject({ code: 'PARTY_ASK_GONE' })
    expect(m.runAsk).not.toHaveBeenCalled()
  })

  it('only lets those who may do it answer', async () => {
    m.requirePermissions.mockResolvedValue({ skip: 'ask' })
    await expect(
      partyAskService.answer('u1', 'ROOM', 'a1', true)
    ).rejects.toMatchObject({ permission: 'skip' })
    expect(m.claim).not.toHaveBeenCalled()
  })

  it('declines without running anything', async () => {
    await partyAskService.answer('u1', 'ROOM', 'a1', false)
    expect(m.runAsk).not.toHaveBeenCalled()
    expect(outcomes()).toEqual(['declined'])
  })

  it('runs an accepted ask with the answerer permissions', async () => {
    m.requirePermissions
      .mockResolvedValueOnce({ skip: 'allow' })
      .mockResolvedValueOnce({ skip: 'ask' })
    await partyAskService.answer('u1', 'ROOM', 'a1', true)
    expect(m.runAsk).toHaveBeenCalledWith({ id: 3, code: 'ROOM' }, stored, {
      skip: 'allow',
    })
    expect(outcomes()).toEqual(['accepted'])
  })

  it('reports late when the asker lost the right or the run fails', async () => {
    m.requirePermissions
      .mockResolvedValueOnce({ skip: 'allow' })
      .mockResolvedValueOnce({ skip: 'block' })
    await expect(
      partyAskService.answer('u1', 'ROOM', 'a1', true)
    ).rejects.toMatchObject({ permission: 'skip' })
    expect(outcomes()).toEqual(['late'])

    m.broadcast.mockClear()
    m.requirePermissions.mockResolvedValue({ skip: 'allow' })
    m.runAsk.mockRejectedValue(new Error('moved on'))
    await expect(
      partyAskService.answer('u1', 'ROOM', 'a1', true)
    ).rejects.toThrow('moved on')
    expect(outcomes()).toEqual(['late'])
  })
})
