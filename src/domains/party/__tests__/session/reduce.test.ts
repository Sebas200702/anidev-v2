/**
 * @module domains/party/__tests__/session/reduce.test
 */
import { describeEvent } from '@party/session/describe'
import type { RoomEvent } from '@party/session/event-types'
import { reduceEvent } from '@party/session/reduce'
import { can } from '@party/session/selectors'
import { describe, expect, it } from 'vitest'
import { createItem, createMember, createRoom } from './support'

const command = (
  revision: number,
  data: Partial<Extract<RoomEvent, { type: 'command' }>['data']>
): RoomEvent => ({
  type: 'command',
  revision,
  data: { id: 'x', actorId: 'noa', type: 'play', ...data },
})

describe('reduceEvent', () => {
  it('ignores a command the snapshot already contains', () => {
    const room = createRoom()
    const old = command(5, { queue: { order: [] } })
    expect(reduceEvent(room, old)).toBe(room)
    expect(describeEvent(room, old)).toBeUndefined()
  })

  it('keeps the bodies of queued items and drops the ones that left', () => {
    const next = reduceEvent(
      createRoom(),
      command(6, {
        type: 'enqueue',
        payload: { items: [createItem('c')] },
        queue: { order: ['b', 'c'] },
      })
    )
    expect(next.order).toEqual(['b', 'c'])
    expect(Object.keys(next.items)).toEqual(['b', 'c'])
    expect(next.revision).toBe(6)
  })

  it('forgets the old playback when the snapshot has none', () => {
    const next = reduceEvent(createRoom(), {
      type: 'queue',
      revision: 9,
      data: { items: [] },
    })
    expect(next.playback).toBeNull()
  })

  it('hands the room over when the host leaves', () => {
    const next = reduceEvent(createRoom(), {
      type: 'members',
      data: { action: 'left', userId: 'ari', newHostId: 'me' },
    })
    expect(next.isNewHost).toBe(true)
    expect(can(next, 'remove')).toBe(true)
    expect(next.members).toHaveLength(2)
  })

  it('ends the room for someone who was removed', () => {
    const next = reduceEvent(createRoom(), {
      type: 'members',
      data: { action: 'left', userId: 'me', isRemoved: true },
    })
    expect(next.ending).toBe('removed')
  })

  it('a new role drops the changes made for that person', () => {
    const room = createRoom({
      members: [createMember('me', { overrides: { skip: 'allow' } })],
    })
    expect(can(room, 'skip')).toBe(true)
    const next = reduceEvent(room, {
      type: 'members',
      data: { action: 'role', userId: 'me', role: 'listener' },
    })
    expect(can(next, 'skip')).toBe(false)
  })
})

describe('describeEvent', () => {
  it('names who did it and to what', () => {
    expect(
      describeEvent(
        createRoom(),
        command(6, { type: 'remove', payload: { uid: 'b' } })
      )?.text
    ).toBe('NOA took out Trailer · Title b')
  })

  it('says nothing about my own actions or an item that simply ended', () => {
    const room = createRoom()
    expect(
      describeEvent(room, command(6, { actorId: 'me', type: 'pause' }))
    ).toBeUndefined()
    expect(
      describeEvent(
        room,
        command(6, { type: 'next', payload: { endedUid: 'a' } })
      )
    ).toBeUndefined()
  })
})
