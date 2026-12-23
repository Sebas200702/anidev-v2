/**
 * @module domains/party/__tests__/session/describe.test
 */
import type { PartyQueueItem } from '@party/schemas'
import { describeEvent } from '@party/session/describe'
import type { CommandData, RoomEvent } from '@party/session/event-types'
import { nameItem, nameItems } from '@party/utils/name-item'
import { describe, expect, it } from 'vitest'
import { createItem, createRoom } from './support'

const episode = (uid: string, number: number) =>
  createItem(uid, {
    kind: 'episode',
    title: `Title ${uid}`,
    subtitle: 'Frieren',
    payload: { number },
  })
const song = (uid: string, subtitle: string | undefined = 'milet') =>
  createItem(uid, { kind: 'music', title: `Song ${uid}`, subtitle })
const chapter = (uid: string, subtitle = 'Ch. 4') =>
  createItem(uid, { kind: 'manga', title: 'Berserk', subtitle })

describe('nameItem', () => {
  it.each([
    [episode('a', 3), 'Frieren · Ep 3 · Title a'],
    [{ ...episode('a', 3), title: 'Episode 3' }, 'Frieren · Ep 3'],
    [song('a'), 'Song a by milet'],
    [{ ...song('a'), subtitle: undefined }, 'Song a'],
    [chapter('a'), 'Berserk · Ch. 4'],
    [
      createItem('a', { title: 'PV 1', subtitle: 'Frieren' }),
      'Frieren · Trailer · PV 1',
    ],
  ])('says whose it is: %#', (item, name) => {
    expect(nameItem(item)).toBe(name)
  })
})

describe('nameItems', () => {
  it('counts what belongs together and names the first of a mix', () => {
    expect(nameItems([episode('a', 1), episode('b', 2)])).toBe(
      '2 episodes of Frieren'
    )
    expect(nameItems([song('a'), song('b')])).toBe('2 songs by milet')
    expect(nameItems([chapter('a'), chapter('b', 'Ch. 5')])).toBe(
      '2 chapters of Berserk'
    )
    expect(nameItems([song('a'), chapter('b'), song('c')])).toBe(
      'Song a by milet and 2 more'
    )
  })
})

describe('what the room is told', () => {
  const items: Record<string, PartyQueueItem> = {
    a: episode('a', 1),
    b: song('b'),
    c: chapter('c'),
    d: episode('d', 2),
  }
  const room = createRoom({ items, order: ['a', 'b', 'c', 'd'] })
  const say = (data: Partial<CommandData>) =>
    describeEvent(room, {
      type: 'command',
      revision: 6,
      data: { actorId: 'noa', ...data },
    } as RoomEvent)
  const on = (uid: string) => ({
    uid,
    status: 'playing' as const,
    positionAt: { position: 0, wallClock: 0 },
    rate: 1,
  })
  const moved = (order: string[]) =>
    say({ type: 'move', payload: { uid: 'd' }, queue: { order } })?.text

  it('says what skipping and going back land on', () => {
    expect(say({ type: 'next', playback: on('b') })?.text).toBe(
      'NOA skipped to Song b by milet'
    )
    expect(say({ type: 'previous', playback: on('c') })?.text).toBe(
      'NOA went back to Berserk · Ch. 4'
    )
  })

  it('says what comes on when an item ends, and nobody did it', () => {
    expect(
      say({ type: 'next', payload: { endedUid: 'a' }, playback: on('b') })
    ).toEqual({ actorId: undefined, text: 'Now on: Song b by milet' })
  })

  it('says where something was moved to', () => {
    expect(moved(['a', 'd', 'b', 'c'])).toBe(
      'NOA moved Frieren · Ep 2 · Title d to play next'
    )
    expect(moved(['a', 'b', 'd', 'c'])).toBe(
      'NOA moved Frieren · Ep 2 · Title d to number 2 in line'
    )
    expect(moved(['d', 'a', 'b', 'c'])).toBe(
      'NOA moved Frieren · Ep 2 · Title d'
    )
  })
})
