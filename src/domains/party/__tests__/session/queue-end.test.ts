/**
 * @module domains/party/__tests__/session/queue-end.test
 */
import { endedLast, goOnAfter } from '@party/session/queue-end'
import { partySessionStore } from '@party/session/store'
import { toPartyItem } from '@party/utils/to-party-item'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ sendCommand: vi.fn(), runQueueEnd: vi.fn() }))

vi.mock('@party/session/commands', () => ({ sendCommand: m.sendCommand }))
vi.mock('@player/services/queue-end', () => ({ runQueueEnd: m.runQueueEnd }))

const setOnEnd = (onEnd: string) => {
  const { prefs } = playerStore.getState()
  playerStore.setState({
    prefs: { ...prefs, queue: { ...prefs.queue, onEnd } },
  } as never)
}

const track = (uid: string): MediaItem => ({
  uid,
  kind: 'trailer',
  resourceId: `trailer:${uid}`,
  title: uid,
  origin: 'user',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { youtubeId: uid },
})

/** Runs goOnAfter and hands back the `send` the player was given. */
const sendOf = () => {
  goOnAfter(createItem('x'))
  return m.runQueueEnd.mock.calls[0][2].send as (c: unknown) => unknown
}

beforeEach(() => {
  vi.clearAllMocks()
  partySessionStore.setState(createRoom())
})

describe('goOnAfter', () => {
  it('does nothing when the host chose to exit', () => {
    setOnEnd('exit')
    goOnAfter(createItem('x'))
    expect(m.runQueueEnd).not.toHaveBeenCalled()
  })

  it('runs the host choice on the item that ended', () => {
    setOnEnd('similar')
    goOnAfter(createItem('x'))
    expect(m.runQueueEnd).toHaveBeenCalledWith(
      'similar',
      expect.objectContaining({ uid: 'x' }),
      { send: expect.any(Function) }
    )
  })

  it('enqueues what the player offers that the room does not have', () => {
    setOnEnd('similar')
    const fresh = track('n')
    sendOf()({ type: 'enqueueMany', items: [track('a'), fresh] })
    expect(m.sendCommand).toHaveBeenCalledWith({
      type: 'enqueue',
      payload: { items: [toPartyItem(fresh)] },
    })
  })

  it('puts on the first one when all of them are already queued', () => {
    setOnEnd('similar')
    sendOf()({ type: 'enqueueMany', items: [track('b'), track('a')] })
    expect(m.sendCommand).toHaveBeenCalledWith({
      type: 'setCurrent',
      payload: { uid: 'b' },
    })
  })

  it('sends nothing for an empty offer', () => {
    setOnEnd('similar')
    sendOf()({ type: 'enqueueMany', items: [] })
    expect(m.sendCommand).not.toHaveBeenCalled()
  })

  it('goes back to the top of the queue on a wrapping next', () => {
    setOnEnd('restart')
    sendOf()({ type: 'next', wrap: true })
    expect(m.sendCommand).toHaveBeenCalledWith({
      type: 'setCurrent',
      payload: { uid: 'a' },
    })
  })

  it('ignores a next without wrap and other commands', () => {
    setOnEnd('restart')
    const send = sendOf()
    send({ type: 'next' })
    send({ type: 'clear' })
    expect(m.sendCommand).not.toHaveBeenCalled()
  })

  it('answers the player with a command envelope', () => {
    setOnEnd('restart')
    expect(sendOf()({ type: 'clear' })).toMatchObject({ type: 'clear' })
  })
})

describe('endedLast', () => {
  const ended = {
    type: 'command',
    revision: 6,
    data: { type: 'next', actorId: 'ari', payload: { endedUid: 'a' } },
  } as never
  const before = createRoom()
  const after = createRoom({ playback: null, userId: 'ari' })

  it('returns the item that ended when the host is left with nothing', () => {
    expect(endedLast(before, after, ended)).toBe(before.items.a)
  })

  it('has nothing for other events or without an ended item', () => {
    expect(endedLast(before, after, { type: 'members' } as never)).toBe(
      undefined
    )
    const plain = { type: 'command', data: { payload: {} } } as never
    expect(endedLast(before, after, plain)).toBe(undefined)
  })

  it('has nothing when something is on or this person is not the host', () => {
    expect(endedLast(before, before, ended)).toBe(undefined)
    const listener = createRoom({
      playback: null,
      members: [createMember('ari', { role: 'host' }), createMember('me')],
      userId: 'me',
    })
    expect(endedLast(before, listener, ended)).toBe(undefined)
  })
})
