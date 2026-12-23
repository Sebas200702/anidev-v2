/**
 * @module domains/party/__tests__/services/open-service.test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const mocks = vi.hoisted(() => ({
  room: vi.fn(),
  levels: vi.fn(),
  queue: vi.fn(),
  playback: vi.fn(),
  load: vi.fn(),
  submit: vi.fn(),
  ask: vi.fn(),
}))
vi.mock('@party/services/room-access', () => ({
  resolveActiveRoom: mocks.room,
  requirePermissions: mocks.levels,
}))
vi.mock('@party/cache/queue-state', () => ({
  queueStateStore: { get: mocks.queue },
}))
vi.mock('@party/cache/playback-state', () => ({
  playbackStateStore: { get: mocks.playback },
}))
vi.mock('@party/services/page-item', () => ({ loadPageItem: mocks.load }))
vi.mock('@party/services/command', () => ({
  partyCommandService: { submit: mocks.submit },
}))
vi.mock('@party/services/ask', () => ({ partyAskService: { ask: mocks.ask } }))

import { levelsOf } from '@party/constants'
import { partyStaleRevision } from '@party/errors'
import { partyOpenService } from '@party/services/open'

const PAGE = '/anime/1/episode/3'
const episode = (number: number) => ({
  uid: `episode:1:${number}`,
  kind: 'episode' as const,
  resourceId: `episode:1:${number}`,
  title: `Episode ${number}`,
  payload: { malId: 1, number },
})
const queueOf = (...items: ReturnType<typeof episode>[]) => ({
  items: Object.fromEntries(items.map((item) => [item.uid, item])),
  order: items.map(({ uid }) => uid),
})
const on = (number: number) => ({
  uid: `episode:1:${number}`,
  status: 'playing',
})
const open = (isReplacing?: boolean) =>
  partyOpenService.open('u', 'ABCDEFGH', PAGE, isReplacing)
const sent = () =>
  mocks.submit.mock.calls.map(([, , { type, payload }]) => ({ type, payload }))

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset()
  mocks.room.mockResolvedValue({ id: 1, revision: 7 })
  mocks.levels.mockResolvedValue(levelsOf('allow'))
  mocks.queue.mockResolvedValue(queueOf(episode(1)))
  mocks.playback.mockResolvedValue(on(1))
  mocks.load.mockResolvedValue(episode(3))
  mocks.submit.mockResolvedValue({ revision: 8, isDuplicate: false })
})

describe('partyOpenService', () => {
  it('puts the page on', async () => {
    expect(await open()).toEqual({ outcome: 'playing' })
    expect(sent()).toEqual([
      { type: 'enqueue', payload: { items: [episode(3)], position: 'now' } },
    ])
  })

  it('does nothing when the room is already on it', async () => {
    mocks.queue.mockResolvedValue(queueOf(episode(3)))
    mocks.playback.mockResolvedValue(on(3))
    expect(await open()).toEqual({ outcome: 'playing' })
    expect(mocks.submit).not.toHaveBeenCalled()
  })

  it('jumps to it when it is queued', async () => {
    mocks.queue.mockResolvedValue(queueOf(episode(1), episode(3)))
    await open()
    expect(sent()).toEqual([
      { type: 'setCurrent', payload: { uid: 'episode:1:3' } },
    ])
    expect(mocks.load).not.toHaveBeenCalled()
  })

  it('starts an idle room', async () => {
    mocks.queue.mockResolvedValue(queueOf())
    mocks.playback.mockResolvedValue(undefined)
    expect(await open()).toEqual({ outcome: 'playing' })
    expect(sent()[0].payload.position).toBeUndefined()
  })

  it('lines it up for who may add but not pick', async () => {
    mocks.levels.mockResolvedValue(levelsOf('block', { add: 'allow' }))
    expect(await open()).toEqual({ outcome: 'queued' })
    expect(sent()[0].payload.position).toBeUndefined()
  })

  it('asks when that is what it takes', async () => {
    mocks.levels.mockResolvedValue(levelsOf('allow', { pick: 'ask' }))
    expect(await open()).toEqual({ outcome: 'asked' })
    expect(mocks.submit).not.toHaveBeenCalled()
    expect(mocks.ask).toHaveBeenCalledOnce()
  })

  it('says what is blocked', async () => {
    mocks.levels.mockResolvedValue(levelsOf('block'))
    expect(await open()).toEqual({ outcome: 'blocked', permission: 'add' })
    expect(mocks.submit).not.toHaveBeenCalled()
  })

  it('empties the queue first only for who may', async () => {
    await open(true)
    expect(sent().map(({ type }) => type)).toEqual(['clear', 'enqueue'])
    mocks.submit.mockClear()
    mocks.levels.mockResolvedValue(levelsOf('allow', { remove: 'block' }))
    await open(true)
    expect(sent().map(({ type }) => type)).toEqual(['enqueue'])
  })

  it('decides again when the room moved on meanwhile', async () => {
    mocks.submit.mockRejectedValueOnce(partyStaleRevision('ABCDEFGH', 8))
    mocks.room
      .mockResolvedValueOnce({ id: 1, revision: 7 })
      .mockResolvedValue({ id: 1, revision: 8 })
    expect(await open()).toEqual({ outcome: 'playing' })
    expect(mocks.submit.mock.calls[1][2].baseRevision).toBe(8)
  })

  it('refuses a page that plays nothing', async () => {
    mocks.load.mockResolvedValue(undefined)
    await expect(open()).rejects.toMatchObject({
      code: 'PARTY_NOTHING_TO_PLAY',
    })
    await expect(
      partyOpenService.open('u', 'ABCDEFGH', '/anime/1/x')
    ).rejects.toMatchObject({ code: 'PARTY_NOTHING_TO_PLAY' })
  })
})
