import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  room: { findPublicByCode: vi.fn() },
  revision: { advance: vi.fn() },
  member: { findView: vi.fn() },
  access: {
    resolveActiveRoom: vi.fn(),
    requirePermissions: vi.fn(),
    missingPermission: vi.fn(),
  },
  dedupe: {
    reserve: vi.fn(),
    find: vi.fn(),
    complete: vi.fn(),
    release: vi.fn(),
  },
  playback: { get: vi.fn(), set: vi.fn() },
  queue: { get: vi.fn(), set: vi.fn() },
  lock: vi.fn(),
  broadcast: vi.fn(),
}))

vi.mock('@party/repositories/room', () => ({
  roomRepository: mocks.room,
  roomRevisionRepository: mocks.revision,
}))
vi.mock('@party/repositories/member', () => ({
  memberRepository: mocks.member,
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
vi.mock('@party/cache/queue-state', () => ({ queueStateStore: mocks.queue }))
vi.mock('@party/cache/room-lock', () => ({ withRoomLock: mocks.lock }))

import { levelsOf } from '@party/constants'
import type { PartyCommand } from '@party/schemas'
import { partyCommandService } from '@party/services/command'
import { authForbidden } from '@shared/errors/auth-errors'

const CODE = 'ABCD2345'
const NOW = 5_000_000
const song = (uid: string) => ({
  uid,
  kind: 'music' as const,
  resourceId: `music:${uid}`,
  title: uid,
  payload: {},
})
const queueOf = (...uids: string[]) => ({
  items: Object.fromEntries(uids.map((uid) => [uid, song(uid)])),
  order: uids,
})
const playing = {
  uid: 'a',
  status: 'playing',
  positionAt: { position: 10, wallClock: NOW - 5000 },
  rate: 1,
}
/** Who `u1` is, as stored with what they queue. */
const adder = { name: 'Noa', avatar: '/n.webp' }
const pause: PartyCommand = { id: 'cmd-1', baseRevision: 4, type: 'pause' }
const enqueue: PartyCommand = {
  id: 'cmd-2',
  baseRevision: 4,
  type: 'enqueue',
  payload: { items: [song('b')] },
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  for (const group of Object.values(mocks)) {
    if (typeof group === 'function') group.mockReset()
    else for (const fn of Object.values(group)) fn.mockReset()
  }
  mocks.access.resolveActiveRoom.mockResolvedValue({ id: 7, code: CODE })
  mocks.access.requirePermissions.mockResolvedValue(levelsOf('allow'))
  mocks.access.missingPermission.mockImplementation((permission: string) =>
    authForbidden({ permission })
  )
  mocks.member.findView.mockResolvedValue({ name: 'Noa', avatar: '/n.webp' })
  mocks.dedupe.reserve.mockResolvedValue(true)
  mocks.dedupe.release.mockResolvedValue(undefined)
  mocks.dedupe.complete.mockResolvedValue(undefined)
  mocks.room.findPublicByCode.mockResolvedValue({ isActive: true, revision: 4 })
  mocks.revision.advance.mockResolvedValue(5)
  mocks.playback.get.mockResolvedValue(playing)
  mocks.playback.set.mockResolvedValue(undefined)
  mocks.queue.get.mockResolvedValue(queueOf('a'))
  mocks.queue.set.mockResolvedValue(undefined)
  mocks.lock.mockImplementation((_code: string, work: () => unknown) => work())
  mocks.broadcast.mockResolvedValue(undefined)
})

describe('submit: playback commands', () => {
  it('sequences the command, stores the new playback and broadcasts it', async () => {
    const result = await partyCommandService.submit('u1', CODE, pause)

    expect(result).toEqual({ revision: 5, isDuplicate: false })
    expect(mocks.revision.advance).toHaveBeenCalledWith(7, 4)
    const next = {
      ...playing,
      status: 'paused',
      positionAt: { position: 15, wallClock: NOW },
    }
    expect(mocks.playback.set).toHaveBeenCalledWith(CODE, next)
    expect(mocks.queue.set).not.toHaveBeenCalled()
    expect(mocks.broadcast).toHaveBeenCalledWith(CODE, {
      type: 'command',
      revision: 5,
      data: { id: 'cmd-1', actorId: 'u1', type: 'pause', playback: next },
    })
    expect(mocks.dedupe.complete).toHaveBeenCalledWith(CODE, 'u1:cmd-1', {
      revision: 5,
    })
  })

  it('takes the actor from the session, not from the body', async () => {
    await partyCommandService.submit('u1', CODE, { ...pause, actorId: 'evil' })
    expect(mocks.broadcast.mock.calls[0][1].data.actorId).toBe('u1')
  })
})

describe('submit: queue commands', () => {
  it('stores the queue and broadcasts the new order, marking who added the items', async () => {
    await partyCommandService.submit('u1', CODE, enqueue)

    expect(mocks.queue.set).toHaveBeenCalledWith(CODE, {
      items: { a: song('a'), b: { ...song('b'), addedBy: 'u1', adder } },
      order: ['a', 'b'],
    })
    expect(mocks.playback.set).not.toHaveBeenCalled()
    expect(mocks.broadcast.mock.calls[0][1]).toEqual({
      type: 'command',
      revision: 5,
      data: {
        id: 'cmd-2',
        actorId: 'u1',
        type: 'enqueue',
        payload: { items: [{ ...song('b'), addedBy: 'u1', adder }] },
        queue: { order: ['a', 'b'] },
      },
    })
  })

  it('navigation changes playback only', async () => {
    mocks.queue.get.mockResolvedValue(queueOf('a', 'b'))

    await partyCommandService.submit('u1', CODE, {
      id: 'n1',
      baseRevision: 4,
      type: 'next',
    })

    expect(mocks.queue.set).not.toHaveBeenCalled()
    expect(mocks.playback.set).toHaveBeenCalledWith(
      CODE,
      expect.objectContaining({ uid: 'b', status: 'playing' })
    )
    expect(mocks.broadcast.mock.calls[0][1].data.queue).toBeUndefined()
  })

  it('removing the current item stores both the queue and the new playback', async () => {
    mocks.queue.get.mockResolvedValue(queueOf('a', 'b'))

    await partyCommandService.submit('u1', CODE, {
      id: 'r1',
      baseRevision: 4,
      type: 'remove',
      payload: { uid: 'a' },
    })

    expect(mocks.queue.set).toHaveBeenCalledWith(CODE, queueOf('b'))
    expect(mocks.playback.set).toHaveBeenCalledWith(
      CODE,
      expect.objectContaining({ uid: 'b' })
    )
    expect(mocks.broadcast.mock.calls[0][1].data.queue).toEqual({
      order: ['b'],
    })
  })

  it('rejects a command that does not fit, without consuming a revision', async () => {
    await expect(
      partyCommandService.submit('u1', CODE, {
        id: 'r2',
        baseRevision: 4,
        type: 'remove',
        payload: { uid: 'ghost' },
      })
    ).rejects.toMatchObject({ code: 'PARTY_QUEUE_INVALID' })

    expect(mocks.revision.advance).not.toHaveBeenCalled()
    expect(mocks.queue.set).not.toHaveBeenCalled()
    expect(mocks.broadcast).not.toHaveBeenCalled()
    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:r2')
  })
})

describe('submit: permissions', () => {
  it('refuses a command whose permission the actor does not have', async () => {
    mocks.access.requirePermissions.mockResolvedValue(
      levelsOf('ask', { add: 'allow' })
    )

    await partyCommandService.submit('u1', CODE, enqueue)
    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN',
      details: { permission: 'play' },
    })
    expect(mocks.lock).toHaveBeenCalledTimes(1)
  })

  it('checks a removal against who added the item', async () => {
    mocks.access.requirePermissions.mockResolvedValue(levelsOf('block'))
    mocks.queue.get.mockResolvedValue({
      items: {
        a: song('a'),
        b: { ...song('b'), addedBy: 'u1', adder },
        c: { ...song('c'), addedBy: 'u2' },
      },
      order: ['a', 'b', 'c'],
    })
    const remove = (uid: string): PartyCommand => ({
      id: `r-${uid}`,
      baseRevision: 4,
      type: 'remove',
      payload: { uid },
    })

    await partyCommandService.submit('u1', CODE, remove('b'))
    await expect(
      partyCommandService.submit('u1', CODE, remove('c'))
    ).rejects.toMatchObject({ details: { permission: 'remove' } })
    expect(mocks.revision.advance).toHaveBeenCalledTimes(1)
    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:r-c')
  })

  it('does nothing when the caller lacks the permission', async () => {
    mocks.access.requirePermissions.mockRejectedValue(authForbidden())

    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' })

    expect(mocks.dedupe.reserve).not.toHaveBeenCalled()
    expect(mocks.lock).not.toHaveBeenCalled()
    expect(mocks.revision.advance).not.toHaveBeenCalled()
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

describe('submit: idempotency and locking', () => {
  it('answers a repeated command with the original revision and applies nothing', async () => {
    mocks.dedupe.reserve.mockResolvedValue(false)
    mocks.dedupe.find.mockResolvedValue({ revision: 5 })

    const result = await partyCommandService.submit('u1', CODE, pause)

    expect(result).toEqual({ revision: 5, isDuplicate: true })
    expect(mocks.lock).not.toHaveBeenCalled()
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })

  it('409s while the first delivery is still being processed', async () => {
    mocks.dedupe.reserve.mockResolvedValue(false)
    mocks.dedupe.find.mockResolvedValue('pending')
    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'PARTY_COMMAND_IN_PROGRESS' })
  })

  it('scopes the id per actor', async () => {
    await partyCommandService.submit('u1', CODE, pause)
    await partyCommandService.submit('u2', CODE, pause)
    expect(mocks.dedupe.reserve).toHaveBeenNthCalledWith(1, CODE, 'u1:cmd-1')
    expect(mocks.dedupe.reserve).toHaveBeenNthCalledWith(2, CODE, 'u2:cmd-1')
  })

  it('runs read, advance and write inside the room lock', async () => {
    const order: string[] = []
    mocks.lock.mockImplementation(async (_c: string, work: () => unknown) => {
      order.push('lock')
      const result = await work()
      order.push('unlock')
      return result
    })
    mocks.queue.get.mockImplementation(async () => {
      order.push('read')
      return queueOf('a')
    })
    mocks.revision.advance.mockImplementation(async () => {
      order.push('advance')
      return 5
    })
    mocks.playback.set.mockImplementation(async () => {
      order.push('write')
    })

    await partyCommandService.submit('u1', CODE, pause)

    expect(order).toEqual(['lock', 'read', 'advance', 'write', 'unlock'])
  })

  it('frees the id and gives up when the room stays busy', async () => {
    mocks.lock.mockRejectedValue(
      Object.assign(new Error('busy'), { code: 'PARTY_COMMAND_IN_PROGRESS' })
    )
    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'PARTY_COMMAND_IN_PROGRESS' })
    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:cmd-1')
  })
})

describe('submit: stale and failures', () => {
  it('rejects a stale base before reading or planning anything', async () => {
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

    expect(mocks.queue.get).not.toHaveBeenCalled()
    expect(mocks.revision.advance).not.toHaveBeenCalled()
    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:cmd-1')
  })

  it('reports a room closed mid-flight as closed, not stale', async () => {
    mocks.room.findPublicByCode.mockResolvedValue({
      isActive: false,
      revision: 4,
    })
    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({ code: 'PARTY_ROOM_CLOSED' })
  })

  it('still reports stale if the compare-and-set loses anyway', async () => {
    mocks.revision.advance.mockResolvedValue(undefined)
    mocks.room.findPublicByCode
      .mockResolvedValueOnce({ isActive: true, revision: 4 })
      .mockResolvedValueOnce({ isActive: true, revision: 5 })

    await expect(
      partyCommandService.submit('u1', CODE, pause)
    ).rejects.toMatchObject({
      code: 'PARTY_STALE_REVISION',
      details: { currentRevision: 5 },
    })
    expect(mocks.playback.set).not.toHaveBeenCalled()
  })

  it('frees the id when storing the state fails, so the client can retry', async () => {
    mocks.playback.set.mockRejectedValue(new Error('redis down'))

    await expect(partyCommandService.submit('u1', CODE, pause)).rejects.toThrow(
      'redis down'
    )

    expect(mocks.dedupe.release).toHaveBeenCalledWith(CODE, 'u1:cmd-1')
    expect(mocks.broadcast).not.toHaveBeenCalled()
  })
})
