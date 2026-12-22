import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  room: {
    create: vi.fn(),
    findPublicByCode: vi.fn(),
    findWithSecretByCode: vi.fn(),
    listPublicActive: vi.fn(),
  },
  member: {
    join: vi.fn(),
    findRole: vi.fn(),
    findView: vi.fn(),
    list: vi.fn(),
    touch: vi.fn(),
    leave: vi.fn(),
    closeRoom: vi.fn(),
  },
  admin: { wasRemoved: vi.fn(), setRules: vi.fn() },
  people: { listForMember: vi.fn() },
  preview: vi.fn(),
  publish: vi.fn(),
  playback: { get: vi.fn(), clear: vi.fn(), touch: vi.fn() },
  queue: { get: vi.fn(), clear: vi.fn(), touch: vi.fn() },
  chat: { list: vi.fn(), clear: vi.fn(), touch: vi.fn() },
  hash: vi.fn(),
  verify: vi.fn(),
  ensureSweeper: vi.fn(),
}))

vi.mock('@party/repositories/room', () => ({
  roomRepository: mocks.room,
  roomPeopleRepository: mocks.people,
}))
vi.mock('@party/services/preview', () => ({ previewRooms: mocks.preview }))
vi.mock('@party/repositories/member', () => ({
  memberRepository: mocks.member,
  memberAdminRepository: mocks.admin,
}))
vi.mock('@party/events', () => ({ publishPartyEvent: mocks.publish }))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: mocks.playback,
}))
vi.mock('@party/cache/queue-state', () => ({ queueStateStore: mocks.queue }))
vi.mock('@party/cache/chat-log', () => ({ chatLogStore: mocks.chat }))
vi.mock('@party/utils/room-password', () => ({
  hashRoomPassword: mocks.hash,
  verifyRoomPassword: mocks.verify,
}))
vi.mock('@party/services/sweeper', () => ({
  ensurePartySweeper: mocks.ensureSweeper,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import { partyRoomService } from '@party/services/room'

const CODE = 'ABCD2345'
const base = {
  id: 7,
  code: CODE,
  ownerId: 'host',
  name: 'Room',
  accessType: 'public',
  isActive: true,
  revision: 0,
  createdAt: new Date(0),
  passwordHash: null,
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
  chatMode: 'everyone',
}
const passwordRoom = { ...base, accessType: 'password', passwordHash: 'h' }

beforeEach(() => {
  for (const group of [
    mocks.room,
    mocks.member,
    mocks.admin,
    mocks.people,
    mocks.playback,
    mocks.queue,
    mocks.chat,
  ]) {
    for (const fn of Object.values(group)) fn.mockReset()
  }
  mocks.publish.mockReset().mockResolvedValue(undefined)
  mocks.hash.mockReset().mockResolvedValue('hashed')
  mocks.verify.mockReset()
  mocks.ensureSweeper.mockReset()
  mocks.playback.touch.mockResolvedValue(undefined)
  mocks.playback.clear.mockResolvedValue(undefined)
  mocks.queue.touch.mockResolvedValue(undefined)
  mocks.queue.clear.mockResolvedValue(undefined)
  mocks.chat.touch.mockResolvedValue(undefined)
  mocks.chat.clear.mockResolvedValue(undefined)
  mocks.chat.list.mockResolvedValue([])
  mocks.queue.get.mockResolvedValue({ items: {}, order: [] })
  mocks.room.findWithSecretByCode.mockResolvedValue(base)
  mocks.admin.wasRemoved.mockResolvedValue(false)
  mocks.preview.mockReset().mockImplementation(async (rooms) => rooms)
})

const rejectsWith = (promise: Promise<unknown>, code: string) =>
  expect(promise).rejects.toMatchObject({ code })

describe('create', () => {
  it('hashes the password and never stores it raw', async () => {
    mocks.room.create.mockResolvedValue({ code: CODE })

    await partyRoomService.create('host', {
      name: 'Room',
      accessType: 'password',
      password: 'long-enough-pass',
    })

    expect(mocks.hash).toHaveBeenCalledWith('long-enough-pass')
    expect(mocks.room.create).toHaveBeenCalledWith({
      ownerId: 'host',
      name: 'Room',
      accessType: 'password',
      passwordHash: 'hashed',
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      chatMode: 'everyone',
    })
  })

  it('does not hash anything for a public room', async () => {
    mocks.room.create.mockResolvedValue({ code: CODE })

    await partyRoomService.create('host', { name: 'R', accessType: 'public' })

    expect(mocks.hash).not.toHaveBeenCalled()
    expect(mocks.room.create).toHaveBeenCalledWith({
      ownerId: 'host',
      name: 'R',
      accessType: 'public',
      passwordHash: undefined,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      chatMode: 'everyone',
    })
  })

  it('keeps the listener permissions the host chose', async () => {
    await partyRoomService.create('host', {
      name: 'R',
      accessType: 'public',
      rolePermissions: { listener: { add: 'ask' } },
    })
    expect(mocks.room.create.mock.calls[0][0].rolePermissions).toEqual({
      dj: DEFAULT_ROLE_PERMISSIONS.dj,
      listener: { ...DEFAULT_ROLE_PERMISSIONS.listener, add: 'ask' },
    })
  })
})

describe('idle sweeper start', () => {
  it('starts lazily on create, list and join', async () => {
    mocks.room.create.mockResolvedValue({ code: CODE })
    mocks.room.listPublicActive.mockResolvedValue([])
    mocks.member.join.mockResolvedValue({ role: 'listener', isNew: true })

    await partyRoomService.create('host', { name: 'R', accessType: 'public' })
    await partyRoomService.list(5)
    await partyRoomService.join('u', CODE)

    expect(mocks.ensureSweeper).toHaveBeenCalledTimes(3)
  })
})

describe('get / list', () => {
  it('404s an unknown room', async () => {
    mocks.room.findWithSecretByCode.mockResolvedValue(undefined)
    await rejectsWith(partyRoomService.get(CODE, 'u'), 'PARTY_ROOM_NOT_FOUND')
  })

  it('shows the room from the door with the viewer’s standing', async () => {
    mocks.member.findRole.mockResolvedValue(undefined)
    mocks.admin.wasRemoved.mockResolvedValue(true)

    const room = await partyRoomService.get(CODE, 'u')

    expect(room.viewer).toEqual({ role: null, isRemoved: true })
    expect(room).not.toHaveProperty('passwordHash')
    expect(room).not.toHaveProperty('id')
  })

  it('lists with the requested limit', async () => {
    mocks.room.listPublicActive.mockResolvedValue([])
    await partyRoomService.list(5)
    expect(mocks.room.listPublicActive).toHaveBeenCalledWith(5)
  })
})

describe('join', () => {
  it('404s an unknown room and 409s a closed one', async () => {
    mocks.room.findWithSecretByCode.mockResolvedValueOnce(undefined)
    await rejectsWith(partyRoomService.join('u', CODE), 'PARTY_ROOM_NOT_FOUND')

    mocks.room.findWithSecretByCode.mockResolvedValueOnce({
      ...base,
      isActive: false,
    })
    await rejectsWith(partyRoomService.join('u', CODE), 'PARTY_ROOM_CLOSED')
  })

  it('refuses someone the host removed, password or not', async () => {
    mocks.admin.wasRemoved.mockResolvedValue(true)
    await rejectsWith(partyRoomService.join('u', CODE), 'AUTH_FORBIDDEN')
    expect(mocks.member.join).not.toHaveBeenCalled()
  })

  it('joins a public room and announces a new member', async () => {
    const member = { userId: 'u', name: 'Noa', role: 'listener' }
    mocks.member.findView.mockResolvedValue(member)
    mocks.member.join.mockResolvedValue({ role: 'listener', isNew: true })

    const result = await partyRoomService.join('u', CODE)

    expect(result.role).toBe('listener')
    expect(result.room).not.toHaveProperty('passwordHash')
    expect(result.room).not.toHaveProperty('id')
    expect(mocks.publish).toHaveBeenCalledWith(CODE, {
      type: 'members',
      data: { action: 'joined', member },
    })
  })

  it('does not announce again when the user was already a member', async () => {
    mocks.member.join.mockResolvedValue({ role: 'dj', isNew: false })

    await partyRoomService.join('u', CODE)

    expect(mocks.publish).not.toHaveBeenCalled()
  })

  it('rejects a missing or wrong password with 403 and does not join', async () => {
    mocks.room.findWithSecretByCode.mockResolvedValue(passwordRoom)
    mocks.member.findRole.mockResolvedValue(undefined)
    mocks.verify.mockResolvedValue(false)

    await rejectsWith(partyRoomService.join('u', CODE), 'AUTH_FORBIDDEN')
    await rejectsWith(
      partyRoomService.join('u', CODE, 'nope'),
      'AUTH_FORBIDDEN'
    )
    expect(mocks.member.join).not.toHaveBeenCalled()
  })

  it('accepts the right password', async () => {
    mocks.room.findWithSecretByCode.mockResolvedValue(passwordRoom)
    mocks.member.findRole.mockResolvedValue(undefined)
    mocks.verify.mockResolvedValue(true)
    mocks.member.join.mockResolvedValue({ role: 'listener', isNew: true })

    await partyRoomService.join('u', CODE, 'right')

    expect(mocks.verify).toHaveBeenCalledWith('right', 'h')
  })

  it('lets an existing member back in without the password', async () => {
    mocks.room.findWithSecretByCode.mockResolvedValue(passwordRoom)
    mocks.member.findRole.mockResolvedValue('dj')
    mocks.member.join.mockResolvedValue({ role: 'dj', isNew: false })

    const result = await partyRoomService.join('u', CODE)

    expect(result.role).toBe('dj')
    expect(mocks.verify).not.toHaveBeenCalled()
  })

  it('succeeds even if announcing the join fails', async () => {
    mocks.member.join.mockResolvedValue({ role: 'listener', isNew: true })
    mocks.publish.mockRejectedValue(new Error('down'))

    await expect(partyRoomService.join('u', CODE)).resolves.toBeDefined()
  })
})

describe('leave', () => {
  it('announces the leave and the new host', async () => {
    mocks.member.leave.mockResolvedValue({
      wasMember: true,
      newHostId: 'next',
      isClosed: false,
    })

    await partyRoomService.leave('host', CODE)

    expect(mocks.publish).toHaveBeenCalledWith(CODE, {
      type: 'members',
      data: { action: 'left', userId: 'host', newHostId: 'next' },
    })
  })

  it('clears the playback state and announces closed when the room empties', async () => {
    mocks.member.leave.mockResolvedValue({
      wasMember: true,
      newHostId: undefined,
      isClosed: true,
    })

    await partyRoomService.leave('host', CODE)

    expect(mocks.playback.clear).toHaveBeenCalledWith(CODE)
    expect(mocks.queue.clear).toHaveBeenCalledWith(CODE)
    expect(mocks.publish).toHaveBeenLastCalledWith(CODE, {
      type: 'closed',
      data: { reason: 'empty' },
    })
  })

  it('is silent when the user was not a member', async () => {
    mocks.member.leave.mockResolvedValue({
      wasMember: false,
      newHostId: undefined,
      isClosed: false,
    })

    await partyRoomService.leave('ghost', CODE)

    expect(mocks.publish).not.toHaveBeenCalled()
  })
})

describe('heartbeat', () => {
  it('touches a member of an active room', async () => {
    mocks.member.touch.mockResolvedValue(true)
    await partyRoomService.heartbeat('u', CODE)
    expect(mocks.member.touch).toHaveBeenCalledWith(7, 'u')
  })

  it('keeps the live state of a quiet room alive', async () => {
    mocks.member.touch.mockResolvedValue(true)

    await partyRoomService.heartbeat('u', CODE)

    expect(mocks.playback.touch).toHaveBeenCalledWith(CODE)
    expect(mocks.queue.touch).toHaveBeenCalledWith(CODE)
  })

  it('does not fail the heartbeat when refreshing the state fails', async () => {
    mocks.member.touch.mockResolvedValue(true)
    mocks.playback.touch.mockRejectedValue(new Error('down'))

    await expect(partyRoomService.heartbeat('u', CODE)).resolves.toBeUndefined()
  })

  it('403s a non-member and 409s a closed room', async () => {
    mocks.member.touch.mockResolvedValue(false)
    await rejectsWith(partyRoomService.heartbeat('u', CODE), 'AUTH_FORBIDDEN')

    mocks.room.findWithSecretByCode.mockResolvedValue({
      ...base,
      isActive: false,
    })
    await rejectsWith(
      partyRoomService.heartbeat('u', CODE),
      'PARTY_ROOM_CLOSED'
    )
  })
})

describe('updateRules', () => {
  it('lets the host change one role, keeping the other, and announces it', async () => {
    mocks.member.findRole.mockResolvedValue('host')

    await partyRoomService.updateRules('host', CODE, {
      rolePermissions: { listener: { skip: 'allow' } },
    })

    const rolePermissions = {
      dj: DEFAULT_ROLE_PERMISSIONS.dj,
      listener: { ...DEFAULT_ROLE_PERMISSIONS.listener, skip: 'allow' },
    }
    expect(mocks.admin.setRules).toHaveBeenCalledWith(7, {
      rolePermissions,
      chatMode: 'everyone',
    })
    expect(mocks.publish).toHaveBeenCalledWith(CODE, {
      type: 'room',
      data: { rolePermissions, chatMode: 'everyone' },
    })
  })

  it('brings the earlier messages back when the chat is turned on again', async () => {
    mocks.member.findRole.mockResolvedValue('host')
    mocks.room.findWithSecretByCode.mockResolvedValue({
      ...base,
      chatMode: 'off',
    })
    mocks.chat.list.mockResolvedValue(['said'])

    await partyRoomService.updateRules('host', CODE, { chatMode: 'picked' })

    expect(mocks.publish.mock.calls.map((call) => call[1])).toEqual([
      {
        type: 'room',
        data: {
          rolePermissions: DEFAULT_ROLE_PERMISSIONS,
          chatMode: 'picked',
        },
      },
      { type: 'chat', data: { action: 'snapshot', messages: ['said'] } },
    ])
  })

  it('is not for a DJ, whatever their permissions', async () => {
    mocks.member.findRole.mockResolvedValue('dj')
    await rejectsWith(
      partyRoomService.updateRules('d', CODE, { chatMode: 'off' }),
      'AUTH_FORBIDDEN'
    )
    expect(mocks.admin.setRules).not.toHaveBeenCalled()
  })
})

describe('close', () => {
  it('lets the host close, clears state and announces', async () => {
    mocks.member.findRole.mockResolvedValue('host')
    mocks.member.closeRoom.mockResolvedValue(true)

    await partyRoomService.close('host', CODE)

    expect(mocks.playback.clear).toHaveBeenCalledWith(CODE)
    expect(mocks.queue.clear).toHaveBeenCalledWith(CODE)
    expect(mocks.publish).toHaveBeenCalledWith(CODE, {
      type: 'closed',
      data: { reason: 'host' },
    })
  })

  it('forbids a DJ from closing', async () => {
    mocks.member.findRole.mockResolvedValue('dj')
    await rejectsWith(partyRoomService.close('d', CODE), 'AUTH_FORBIDDEN')
    expect(mocks.member.closeRoom).not.toHaveBeenCalled()
  })

  it('409s an already closed room', async () => {
    mocks.room.findWithSecretByCode.mockResolvedValue({
      ...base,
      isActive: false,
    })
    await rejectsWith(partyRoomService.close('host', CODE), 'PARTY_ROOM_CLOSED')
  })
})

describe('stream access', () => {
  it('opens the stream for a member with members and playback snapshots', async () => {
    mocks.member.findRole.mockResolvedValue('listener')
    const host = { userId: 'host', name: 'Ari', role: 'host', overrides: {} }
    mocks.member.list.mockResolvedValue([host])
    const playback = {
      uid: null,
      status: 'idle',
      positionAt: { position: 0, wallClock: 1 },
      rate: 1,
    }
    mocks.playback.get.mockResolvedValue(playback)

    const { getInitialEvents } = await partyRoomService.authorizeStream(
      'u',
      CODE
    )

    const initial = await getInitialEvents()
    expect(initial).toEqual([
      {
        type: 'room',
        data: {
          name: 'Room',
          rolePermissions: DEFAULT_ROLE_PERMISSIONS,
          chatMode: 'everyone',
        },
      },
      {
        type: 'members',
        data: { action: 'snapshot', members: [host] },
      },
      { type: 'chat', data: { action: 'snapshot', messages: [] } },
      { type: 'queue', revision: 0, data: { items: [] } },
      { type: 'playback', revision: 0, data: playback },
    ])
  })

  it('says nothing of the chat while it is off', async () => {
    mocks.member.findRole.mockResolvedValue('listener')
    mocks.member.list.mockResolvedValue([])
    mocks.room.findWithSecretByCode.mockResolvedValue({
      ...base,
      chatMode: 'off',
    })
    const stream = await partyRoomService.authorizeStream('u', CODE)
    const types = (await stream.getInitialEvents()).map(({ type }) => type)
    expect(types).toEqual(['room', 'members', 'queue'])
    expect(mocks.chat.list).not.toHaveBeenCalled()
  })

  it('sends the queue, in order, between members and playback', async () => {
    const song = (uid: string) => ({
      uid,
      kind: 'music',
      resourceId: `music:${uid}`,
      title: uid,
      payload: {},
    })
    mocks.member.findRole.mockResolvedValue('listener')
    mocks.member.list.mockResolvedValue([])
    mocks.queue.get.mockResolvedValue({
      items: { b: song('b'), a: song('a') },
      order: ['a', 'b'],
    })
    mocks.playback.get.mockResolvedValue({
      uid: 'a',
      status: 'paused',
      positionAt: { position: 0, wallClock: 1 },
      rate: 1,
    })

    const { getInitialEvents } = await partyRoomService.authorizeStream(
      'u',
      CODE
    )
    const events = await getInitialEvents()

    expect(events.map((e) => e.type)).toEqual([
      'room',
      'members',
      'chat',
      'queue',
      'playback',
    ])
    expect(events[3]).toEqual({
      type: 'queue',
      revision: 0,
      data: { items: [song('a'), song('b')] },
    })
  })

  it('omits the playback snapshot when nothing is stored', async () => {
    mocks.member.findRole.mockResolvedValue('listener')
    mocks.member.list.mockResolvedValue([])
    mocks.playback.get.mockResolvedValue(undefined)

    const { getInitialEvents } = await partyRoomService.authorizeStream(
      'u',
      CODE
    )

    expect((await getInitialEvents()).map((e) => e.type)).toEqual([
      'room',
      'members',
      'chat',
      'queue',
    ])
    expect(mocks.queue.get).toHaveBeenCalledWith(CODE)
  })

  it('refuses the stream to non-members and for closed rooms', async () => {
    mocks.member.findRole.mockResolvedValue(undefined)
    await rejectsWith(
      partyRoomService.authorizeStream('x', CODE),
      'AUTH_FORBIDDEN'
    )

    mocks.room.findWithSecretByCode.mockResolvedValue({
      ...base,
      isActive: false,
    })
    await rejectsWith(
      partyRoomService.authorizeStream('x', CODE),
      'PARTY_ROOM_CLOSED'
    )
  })
})
