import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  forRooms: vi.fn(),
  queue: vi.fn(),
  playback: vi.fn(),
}))
vi.mock('@party/repositories/room', () => ({
  roomPeopleRepository: { forRooms: mocks.forRooms },
}))
vi.mock('@party/cache/queue-state', () => ({
  queueStateStore: { get: mocks.queue },
}))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: { get: mocks.playback },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

import { previewRooms } from '@party/services/preview'

const room = { code: 'ABCD2345', name: 'Night' } as never
const item = (uid: string) => ({
  uid,
  kind: 'music',
  resourceId: `music:${uid}`,
  title: uid,
  durationSeconds: 100,
  payload: { secret: 1 },
  addedBy: 'host',
})

beforeEach(() => {
  mocks.forRooms.mockResolvedValue(
    new Map([
      ['ABCD2345', { memberCount: 2, people: [{ name: 'Ari', avatar: null }] }],
    ])
  )
  mocks.queue.mockResolvedValue({
    items: { a: item('a'), b: item('b'), c: item('c') },
    order: ['a', 'b', 'c'],
  })
  mocks.playback.mockResolvedValue({
    uid: 'a',
    status: 'paused',
    positionAt: { position: 40, wallClock: 0 },
    rate: 1,
  })
})

it('shows who is inside, what plays and what follows', async () => {
  const [preview] = await previewRooms([room])
  expect(preview).toMatchObject({
    name: 'Night',
    memberCount: 2,
    nowPlaying: { title: 'a', position: 40, isPlaying: false },
    upNext: { title: 'b', count: 2 },
  })
  expect(preview?.nowPlaying).not.toHaveProperty('payload')
  expect(preview?.nowPlaying).not.toHaveProperty('addedBy')
})

it('lists the room without its music when the live state is down', async () => {
  mocks.playback.mockRejectedValue(new Error('down'))
  const [preview] = await previewRooms([room])
  expect(preview).toMatchObject({
    memberCount: 2,
    nowPlaying: null,
    upNext: null,
  })
})
