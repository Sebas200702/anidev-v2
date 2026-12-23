import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const m = vi.hoisted(() => ({
  findPublicByCode: vi.fn(),
  getPlayback: vi.fn(),
  applyCommand: vi.fn(),
  withRoomLock: vi.fn((_code: string, run: () => unknown) => run()),
}))
vi.mock('@party/cache/room-lock', () => ({ withRoomLock: m.withRoomLock }))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: { get: m.getPlayback },
}))
vi.mock('@party/repositories/room', () => ({
  roomRepository: { findPublicByCode: m.findPublicByCode },
}))
vi.mock('@party/services/command', () => ({ applyCommand: m.applyCommand }))

import { runAsk } from '@party/services/ask/run'
import type { PartyCommand, StoredAsk } from '@party/schemas'
import type { PartyPermissionLevels } from '@party/types'

const room = { id: 7, code: 'ROOM' }
const levels = {} as PartyPermissionLevels
const stored = (command: unknown, uid: string | null = 'x1') =>
  ({ id: 'a1', userId: 'u1', command, uid, permissions: [] }) as StoredAsk

beforeEach(() => {
  vi.clearAllMocks()
  m.findPublicByCode.mockResolvedValue({ revision: 12 })
  m.getPlayback.mockResolvedValue({ uid: 'x1' })
  m.applyCommand.mockResolvedValue(13)
})

describe('runAsk', () => {
  it('applies the command on the current revision as the asker', async () => {
    const command = { type: 'rate', payload: { rate: 2 } } as PartyCommand
    expect(await runAsk(room, stored(command), levels)).toBe(13)
    expect(m.withRoomLock).toHaveBeenCalledWith('ROOM', expect.any(Function))
    expect(m.applyCommand).toHaveBeenCalledWith(
      { roomId: 7, code: 'ROOM', actorId: 'u1', permissions: levels },
      { ...command, baseRevision: 12 }
    )
  })

  it('fails when the room is gone', async () => {
    m.findPublicByCode.mockResolvedValue(undefined)
    await expect(
      runAsk(room, stored({ type: 'rate' }), levels)
    ).rejects.toMatchObject({ code: 'PARTY_ROOM_NOT_FOUND' })
    expect(m.applyCommand).not.toHaveBeenCalled()
  })

  it('drops an item-bound ask once another item plays', async () => {
    m.getPlayback.mockResolvedValue({ uid: 'other' })
    for (const type of ['next', 'previous', 'seek'])
      await expect(
        runAsk(room, stored({ type }), levels)
      ).rejects.toMatchObject({ code: 'PARTY_ASK_GONE' })
    m.getPlayback.mockResolvedValue(undefined)
    await expect(
      runAsk(room, stored({ type: 'next' }), levels)
    ).rejects.toMatchObject({ code: 'PARTY_ASK_GONE' })
    expect(m.applyCommand).not.toHaveBeenCalled()
  })

  it('matches an item-bound ask asked with nothing playing', async () => {
    m.getPlayback.mockResolvedValue(undefined)
    await runAsk(room, stored({ type: 'next' }, null), levels)
    expect(m.applyCommand).toHaveBeenCalledTimes(1)
  })
})
