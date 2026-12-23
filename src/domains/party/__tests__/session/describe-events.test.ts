/**
 * @module domains/party/__tests__/session/describe-events.test
 */
import { describeEvent } from '@party/session/describe'
import type { CommandData, RoomEvent } from '@party/session/event-types'
import { describe, expect, it } from 'vitest'
import { createItem, createMember, createRoom } from './support'

const room = createRoom({
  items: {
    a: createItem('a', { title: 'PV 1', subtitle: 'Frieren' }),
    b: createItem('b', { title: 'PV 2', subtitle: 'Frieren' }),
  },
})
const command = (data: Partial<CommandData>, revision = 6): RoomEvent =>
  ({
    type: 'command',
    revision,
    data: { actorId: 'noa', ...data },
  }) as RoomEvent
const text = (data: Partial<CommandData>) =>
  describeEvent(room, command(data))?.text
const members = (data: object) =>
  describeEvent(room, { type: 'members', data } as RoomEvent)

describe('describeEvent for commands', () => {
  it('says what was added, and nothing for what a player lined up', () => {
    const items = [createItem('x', { title: 'PV 3', subtitle: 'Frieren' })]
    expect(text({ type: 'enqueue', payload: { items } })).toBe(
      'NOA added Frieren · Trailer · PV 3'
    )
    const auto = items.map((item) => ({ ...item, origin: 'auto' as const }))
    expect(text({ type: 'enqueue', payload: { items: auto } })).toBeUndefined()
  })

  it('says what was put on right away', () => {
    const items = [createItem('x', { title: 'PV 3', subtitle: 'Frieren' })]
    expect(text({ type: 'enqueue', payload: { items, position: 'now' } })).toBe(
      'NOA put on Frieren · Trailer · PV 3'
    )
  })

  it('has nothing to say about an empty enqueue', () => {
    expect(text({ type: 'enqueue' })).toBeUndefined()
  })

  it('names removed and chosen items from the room as it was', () => {
    expect(text({ type: 'remove', payload: { uid: 'a' } })).toBe(
      'NOA took out Frieren · Trailer · PV 1'
    )
    expect(text({ type: 'setCurrent', payload: { uid: 'b' } })).toBe(
      'NOA put on Frieren · Trailer · PV 2'
    )
    expect(text({ type: 'remove', payload: { uid: 'gone' } })).toBeUndefined()
  })

  it('says the simple actions', () => {
    expect(text({ type: 'clear' })).toBe('NOA cleared the queue')
    expect(text({ type: 'play' })).toBe('NOA pressed play')
    expect(text({ type: 'pause' })).toBe('NOA paused')
    expect(text({ type: 'next' })).toBe('NOA skipped ahead')
    expect(text({ type: 'previous' })).toBe('NOA went back')
  })

  it('says the second skipped to and the speed', () => {
    const playback = {
      uid: 'a',
      status: 'playing' as const,
      positionAt: { position: 75, wallClock: 0 },
      rate: 1.5,
    }
    expect(text({ type: 'seek', playback })).toBe('NOA skipped to 01:15')
    expect(text({ type: 'seek' })).toBeUndefined()
    expect(text({ type: 'rate', playback })).toBe('NOA set the speed to 1.5×')
    expect(text({ type: 'rate' })).toBe('NOA set the speed to 1×')
  })

  it('stays silent for old revisions and for own actions', () => {
    expect(describeEvent(room, command({ type: 'play' }, 5))).toBeUndefined()
    expect(
      describeEvent(room, command({ type: 'play', actorId: 'me' }))
    ).toBeUndefined()
  })

  it('does not announce an end already known', () => {
    const ended = command({
      type: 'next',
      payload: { endedUid: 'a' },
      playback: { ...(room.playback as object), uid: 'b' },
    })
    expect(describeEvent(room, { ...ended, revision: 5 } as RoomEvent)).toBe(
      undefined
    )
    const nothing = command({ type: 'next', payload: { endedUid: 'a' } })
    expect(describeEvent(room, nothing)).toBeUndefined()
  })
})

describe('describeEvent for members', () => {
  it('uses the name the newcomer brings', () => {
    expect(
      members({ action: 'joined', member: createMember('zed') })?.text
    ).toBe('ZED came in')
  })

  it.each([
    [{ action: 'left', userId: 'noa' }, 'NOA left'],
    [
      { action: 'left', userId: 'noa', isLost: true },
      'NOA lost the connection',
    ],
    [{ action: 'left', userId: 'noa', isRemoved: true }, 'NOA was removed'],
    [{ action: 'role', userId: 'noa', role: 'dj' }, 'NOA is a DJ now'],
    [{ action: 'host', userId: 'noa' }, 'NOA is the host now'],
  ])('says %j', (data, said) => {
    expect(members(data)?.text).toBe(said)
  })

  it('has nothing for role drops, chat and snapshots', () => {
    expect(members({ action: 'role', userId: 'noa', role: 'listener' })).toBe(
      undefined
    )
    expect(members({ action: 'chat', userId: 'noa', canChat: true })).toBe(
      undefined
    )
    expect(members({ action: 'snapshot', members: [] })).toBeUndefined()
  })

  it('stays silent for own movements and unrelated events', () => {
    expect(members({ action: 'left', userId: 'me' })).toBeUndefined()
    expect(
      describeEvent(room, { type: 'closed', data: { reason: 'host' } })
    ).toBeUndefined()
  })
})
