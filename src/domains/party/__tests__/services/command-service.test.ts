import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  room: { findPublicByCode: vi.fn() },
  revision: { advance: vi.fn() },
  access: {
    resolveActiveRoom: vi.fn(),
    requireAction: vi.fn(),
  },
  dedupe: {
    reserve: vi.fn(),
    find: vi.fn(),
    complete: vi.fn(),
    release: vi.fn(),
  },
  playback: { get: vi.fn(), set: vi.fn() },
  broadcast: vi.fn(),
}))

vi.mock('@party/repositories/room', () => ({
  roomRepository: mocks.room,
  roomRevisionRepository: mocks.revision,
}))
vi.mock('@party/services/room/access', () => mocks.access)
vi.mock('@party/services/room/broadcast', () => ({
  broadcast: mocks.broadcast,
}))
vi.mock('@party/cache/command-dedupe', () => ({
  commandDedupeStore: mocks.dedupe,
}))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: mocks.playback,
}))

import { partyCommandService } from '@party/services/command'
import { authForbidden } from '@shared/errors/auth-errors'

const CODE = 'ABCD2345'
const NOW = 5_000_000
const pause = { id: 'cmd-1', baseRevision: 4, type: 'pause' } as const
const queueAdd = {
  id: 'cmd-2',
  baseRevision: 4,
  type: 'queue',
  payload: { op: 'add' },
} as const
const stored = {
  uid: 'item-1',
  status: 'playing',
  positionAt: { position: 10, wallClock: NOW - 5000 },
  rate: 1,
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  for (const group of Object.values(mocks)) {
    if (typeof group === 'function') group.mockReset()
    else for (const fn of Object.values(group)) fn.mockReset()
  }
  mocks.access.resolveActiveRoom.mockResolvedValue({ id: 7, code: CODE })
  mocks.access.requireAction.mockResolvedValue('host')
  mocks.dedupe.reserve.mockResolvedValue(true)
  mocks.dedupe.release.mockResolvedValue(undefined)
  mocks.dedupe.complete.mockResolvedValue(undefined)
  mocks.revision.advance.mockResolvedValue(5)
  mocks.playback.get.mockResolvedValue(stored)
  mocks.playback.set.mockResolvedValue(undefined)
  mocks.broadcast.mockResolvedValue(undefined)
})

describe('submit: success', () => {
  it('sequences a playback command, stores the new state and broadcasts it', async () => {
    const result = await partyCommandService.submit('u1', CODE, pause)

    expect(result).toEqual({ revision: 5, isDuplicate: false })
    expect(mocks.revision.advance).toHaveBeenCalledWith(7, 4)
    const nextState = {
      ...stored,
      status: 'paused',
      positionAt: { position: 15, wallClock: NOW },
    }
    expect(mocks.playback.set).toHaveBeenCalledWith(CODE, nextState)
    expect(mocks.broadcast).toHaveBeenCalledWith(CODE, {
      type: 'command',
      revision: 5,
      data: {
        id: 'cmd-1',
        actorId: 'u1',
        type: 'pause',
        payload: undefined,
        playback: nextState,
      },
    })
    expect(mocks.dedupe.complete).toHaveBeenCalledWith(CODE, 'u1:cmd-1', {
      revision: 5,
    })
  })

  it('takes the actor from the session, not from the body', async () => {
    await partyCommandService.submit('u1', CODE, {
      ...pause,
      actorId: 'someone-else',
    })

    expect(mocks.broadcast.mock.calls[0][1].data.actorId).toBe('u1')
  })

  it('relays queue commands untouched, without playback state', async () => {
    await partyCommandService.submit('u1', CODE, queueAdd)

    expect(mocks.playback.get).not.toHaveBeenCalled()
    expect(mocks.playback.set).not.toHaveBeenCalled()
    expect(mocks.broadcast.mock.calls[0][1].data).toEqual({
      id: 'cmd-2',
      actorId: 'u1',
      type: 'queue',
      payload: { op: 'add' },
    })
  })
})

describe('submit: permissions', () => {
  it('requires controlPlayback for playback and editQueue for the queue', async () => {
    await partyCommandService.submit('u1', CODE, pause)
    await partyCommandService.submit('u1', CODE, queueAdd)

    expect(mocks.access.requireAction).toHaveBeenNthCalledWith(
      1,
      7,
      'u1',
      'controlPlayback'
    )
    expect(mocks.access.requireAction).toHaveBeenNthCalledWith(
      2,
      7,
      'u1',
      'editQueue'
    )
  })

  it('does nothing when the caller lacks the permission', async () => {
    mocks.access.requireAction.mockRejectedValue(authForbidden())

    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })

    expect(mocks.dedupe.reserve).not.toHaveBeenCalled()
    expect(mocks.revision.advance).not.toHaveBeenCalled()
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })

  it('propagates a closed or unknown room', async () => {
    mocks.access.resolveActiveRoom.mockRejectedValue(
      Object.assign(new Error('closed'), { code: 'PARTY_ROOM_CLOSED' })
    )
    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'PARTY_ROOM_CLOSED' })
  })
})

describe('submit: idempotency', () => {
  it('answers a repeated command with the original revision and applies nothing', async () => {
    mocks.dedupe.reserve.mockResolvedValue(false)
    mocks.dedupe.find.mockResolvedValue({ revision: 5 })

    const result = await partyCommandService.submit('u1', CODE, pause)

    expect(result).toEqual({ revision: 5, isDuplicate: true })
    expect(mocks.revision.advance).not.toHaveBeenCalled()
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })

  it('409s while the first delivery is still being processed', async () => {
    mocks.dedupe.reserve.mockResolvedValue(false)
    mocks.dedupe.find.mockResolvedValue('pending')

    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'PARTY_COMMAND_IN_PROGRESS' })
  })

  it('scopes the id per actor so nobody can squat another member id', async () => {
    await partyCommandService.submit('u1', CODE, pause)
    await partyCommandService.submit('u2', CODE, pause)

    expect(mocks.dedupe.reserve).toHaveBeenNthCalledWith(1, CODE, 'u1:cmd-1')
    expect(mocks.dedupe.reserve).toHaveBeenNthCalledWith(2, CODE, 'u2:cmd-1')
  })
})

describe('submit: stale and failures', () => {
  it('rejects a stale base with the current revision and frees the id', async () => {
    mocks.revision.advance.mockResolvedValue(undefined)
    mocks.room.findPublicByCode.mockResolvedValue({
      isActive: true,
      revision: 9,
    })

    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({
      code: 'PARTY_STALE_REVISION',
      details: { code: CODE, currentRevision: 9 },
    })

    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:cmd-1')
    expect(mocks.playback.set).not.toHaveBeenCalled()
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })

  it('reports a room closed mid-flight as closed, not stale', async () => {
    mocks.revision.advance.mockResolvedValue(undefined)
    mocks.room.findPublicByCode.mockResolvedValue({
      isActive: false,
      revision: 4,
    })

    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'PARTY_ROOM_CLOSED' })
    expect(mocks.dedupe.release).toHaveBeenCalled()
  })

  it('frees the id when applying the state fails, so the client can retry', async () => {
    mocks.playback.set.mockRejectedValue(new Error('redis down'))

    await expect(partyCommandService.submit('u1', CODE, pause)).rejects.toThrow(
      'redis down'
    )

    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:cmd-1')
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })
})
