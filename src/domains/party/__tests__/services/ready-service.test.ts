/**
 * @module domains/party/__tests__/services/ready-service.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const mocks = vi.hoisted(() => ({
  playback: { get: vi.fn(), set: vi.fn() },
  add: vi.fn(),
  list: vi.fn(),
  find: vi.fn(),
  advance: vi.fn(),
  broadcast: vi.fn(),
}))
vi.mock('@party/services/room-access', () => ({
  resolveActiveRoom: async (code: string) => ({ id: 1, code }),
  requireMemberRole: async () => 'listener',
}))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: mocks.playback,
}))
vi.mock('@party/cache/ready-store', () => ({ readyStore: { add: mocks.add } }))
vi.mock('@party/cache/room-lock', () => ({
  withRoomLock: (_code: string, work: () => unknown) => work(),
}))
vi.mock('@party/repositories/member', () => ({
  memberRepository: { list: mocks.list },
}))
vi.mock('@party/repositories/room', () => ({
  roomRepository: { findPublicByCode: mocks.find },
  roomRevisionRepository: { advance: mocks.advance },
}))
vi.mock('@party/services/room-broadcast', () => ({
  broadcast: mocks.broadcast,
}))

import { READY_WAIT_SECONDS } from '@party/constants'
import { partyReadyService } from '@party/services/ready'

const NOW = 5_000_000
const waiting = {
  uid: 'a',
  status: 'loading',
  positionAt: { position: 0, wallClock: NOW - 9000 },
  rate: 1,
}
const ready = (uid = 'a') => partyReadyService.markReady('noa', 'CODE', uid)

beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
  for (const mock of Object.values(mocks))
    if ('mockReset' in mock) mock.mockReset()
  mocks.playback.set.mockReset()
  mocks.playback.get.mockReset().mockResolvedValue(waiting)
  mocks.list.mockResolvedValue([{ userId: 'noa' }, { userId: 'mika' }])
  mocks.find.mockResolvedValue({ isActive: true, revision: 4 })
  mocks.advance.mockResolvedValue(5)
  mocks.add.mockResolvedValue({ userIds: ['noa', 'mika'], firstAt: NOW })
})
afterEach(() => vi.useRealTimers())

describe('partyReadyService', () => {
  it('starts the clock now, once everybody has it', async () => {
    await ready()
    const data = {
      ...waiting,
      status: 'playing',
      positionAt: { position: 0, wallClock: NOW },
    }
    expect(mocks.playback.set).toHaveBeenCalledWith('CODE', data)
    expect(mocks.broadcast).toHaveBeenCalledWith('CODE', {
      type: 'playback',
      revision: 5,
      data,
    })
  })

  it('waits for whoever is still loading, but not forever', async () => {
    mocks.add.mockResolvedValue({ userIds: ['noa'], firstAt: NOW })
    await ready()
    expect(mocks.broadcast).not.toHaveBeenCalled()
    mocks.add.mockResolvedValue({
      userIds: ['noa'],
      firstAt: NOW - READY_WAIT_SECONDS * 1000,
    })
    await ready()
    expect(mocks.broadcast).toHaveBeenCalledOnce()
  })

  it('ignores answers about something else or a room already going', async () => {
    await ready('b')
    mocks.playback.get.mockResolvedValue({ ...waiting, status: 'playing' })
    await ready()
    expect(mocks.add).not.toHaveBeenCalled()
  })

  it('asks again once the room has a version', async () => {
    mocks.playback.get.mockResolvedValue({
      ...waiting,
      version: { key: 'sub:en', seconds: 1402 },
    })
    await ready()
    expect(mocks.add).toHaveBeenCalledWith(
      'CODE',
      `${NOW - 9000}:1402`,
      'noa',
      NOW
    )
  })

  it('does not start what was changed meanwhile', async () => {
    mocks.playback.get
      .mockResolvedValueOnce(waiting)
      .mockResolvedValue({ ...waiting, uid: 'b' })
    await ready()
    expect(mocks.advance).not.toHaveBeenCalled()
  })
})
