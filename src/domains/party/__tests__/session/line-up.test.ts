/**
 * The host's queue preferences, applied to the room.
 *
 * @module domains/party/__tests__/session/line-up.test
 */
import { startLineUp } from '@party/session/line-up'
import { endedLast } from '@party/session/queue-end'
import { sendCommand } from '@party/session/commands'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { toPlayerItem } from '@party/utils/to-party-item'
import { playerStore } from '@player/stores/use-player-store/store'
import type { AutoNextKind } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember, createRoom } from './support'

vi.mock('@party/session/commands', () => ({ sendCommand: vi.fn() }))

const episode = (number: number, malId = 1, change = {}) =>
  createItem(`episode:${malId}:${number}`, {
    kind: 'episode',
    resourceId: `episode:${malId}:${number}`,
    payload: { malId, number, episodeId: '' },
    ...change,
  })
const enter = (
  items: ReturnType<typeof episode>[],
  role: 'host' | 'dj' = 'host'
) =>
  partySessionStore.setState(
    createRoom({
      isReady: true,
      members: [createMember('me', { role })],
      items: Object.fromEntries(items.map((item) => [item.uid, item])),
      order: items.map(({ uid }) => uid),
      playback: {
        uid: items[0].uid,
        status: 'playing',
        positionAt: { position: 0, wallClock: 0 },
        rate: 1,
      },
    })
  )
const goesOn = (autoNext: AutoNextKind[]) =>
  playerStore.setState(({ prefs }) => ({
    prefs: { ...prefs, queue: { ...prefs.queue, autoNext } },
  }))
const fetchNext = vi.fn()
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))
let stop = () => {}
const run = async () => {
  stop = startLineUp(fetchNext)
  await settle()
  return vi.mocked(sendCommand).mock.calls.map(([body]) => body)
}

beforeEach(() => {
  vi.mocked(sendCommand).mockReset()
  fetchNext
    .mockReset()
    .mockResolvedValue([episode(4), episode(5)].map(toPlayerItem))
  goesOn(['episode', 'manga', 'music'])
})
afterEach(() => {
  stop()
  partySessionStore.setState(NO_SESSION)
})

describe('startLineUp', () => {
  it('lines up what follows, marked as nobody’s choice', async () => {
    enter([episode(3)])
    const [body] = await run()
    expect(body).toMatchObject({ type: 'enqueue' })
    if (body.type !== 'enqueue') return
    expect(body.payload.items.map(({ uid, origin }) => [uid, origin])).toEqual([
      ['episode:1:4', 'auto'],
      ['episode:1:5', 'auto'],
    ])
    expect(body.payload.position).toBeUndefined()
  })

  it('is one device’s job: the host’s', async () => {
    enter([episode(3)], 'dj')
    expect(await run()).toEqual([])
  })

  it('respects who wants to choose every time', async () => {
    goesOn(['manga', 'music'])
    enter([episode(3)])
    expect(await run()).toEqual([])
  })

  it('waits for its turn behind another anime lined up before', async () => {
    enter([episode(3), episode(8, 2, { origin: 'auto' })])
    expect(await run()).toEqual([])
  })

  it('asks once for the end of a series', async () => {
    fetchNext.mockResolvedValue([])
    enter([episode(3)])
    await run()
    partySessionStore.setState({
      members: [createMember('me', { role: 'host' })],
    })
    await settle()
    expect(fetchNext).toHaveBeenCalledOnce()
  })
})

describe('endedLast', () => {
  const ended = (endedUid?: string) => ({
    type: 'command' as const,
    revision: 6,
    data: { id: 'c', actorId: 'noa', type: 'next', payload: { endedUid } },
  })
  const rooms = (role: 'host' | 'dj' = 'host') => {
    enter([episode(3)], role)
    const before = partySessionStore.getState()
    return [before, { ...before, playback: null }] as const
  }

  it('knows the last thing ended by itself, on the host’s device', () => {
    const [before, after] = rooms()
    const uid = 'episode:1:3'
    expect(endedLast(before, after, ended(uid))?.uid).toBe(uid)
    expect(endedLast(before, before, ended(uid))).toBeUndefined()
    expect(endedLast(before, after, ended())).toBeUndefined()
    expect(endedLast(...rooms('dj'), ended(uid))).toBeUndefined()
  })
})
