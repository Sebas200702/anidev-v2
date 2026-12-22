import { describe, expect, it } from 'vitest'
import { levelsOf } from '@party/constants'
import { checkCommand, staticPermissions } from '@party/policies/command'
import type { PartyCommand } from '@party/schemas'
import type { PartyPermission } from '@party/types'

const NOW = 1_000_000
const item = (uid: string, addedBy: string, durationSeconds?: number) => ({
  uid,
  kind: 'music' as const,
  resourceId: `music:${uid}`,
  title: uid,
  payload: {},
  addedBy,
  durationSeconds,
})
const queue = {
  items: { a: item('a', 'host', 100), b: item('b', 'me'), c: item('c', 'x') },
  order: ['a', 'b', 'c'],
}
const at = (position: number, status = 'playing') => ({
  uid: 'a',
  status,
  positionAt: { position, wallClock: NOW },
  rate: 1,
})
const command = (type: string, payload?: unknown) =>
  ({ id: 'c', baseRevision: 0, type, payload }) as unknown as PartyCommand
const check = (
  cmd: PartyCommand,
  permissions: PartyPermission[],
  playback = at(10)
) =>
  checkCommand(cmd, {
    actorId: 'me',
    permissions: levelsOf(
      'ask',
      Object.fromEntries(permissions.map((name) => [name, 'allow']))
    ),
    queue,
    playback,
    nowMs: NOW,
  })

describe('staticPermissions', () => {
  it.each([
    ['play', undefined, ['play']],
    ['play', { position: 4 }, ['play', 'seek']],
    ['pause', undefined, ['play']],
    ['seek', { position: 4 }, ['seek']],
    ['rate', { rate: 2 }, ['rate']],
    ['setCurrent', { uid: 'a' }, ['pick']],
    ['enqueue', { items: [] }, ['add']],
    ['enqueue', { items: [], position: 'next' }, ['add', 'order']],
    ['move', { uid: 'a', toIndex: 0 }, ['order']],
    ['clear', undefined, ['remove']],
    ['next', undefined, ['skip']],
    ['previous', undefined, ['skip']],
    // Depend on the queue, so they are decided with it.
    ['remove', { uid: 'a' }, []],
    ['next', { endedUid: 'a' }, []],
  ])('%s %j needs %j', (type, payload, expected) => {
    expect(staticPermissions(command(type, payload))).toEqual(expected)
  })
})

describe('checkCommand: remove', () => {
  it('lets anyone take back what they added', () => {
    expect(check(command('remove', { uid: 'b' }), [])).toBeUndefined()
  })

  it('needs `remove` for what someone else added', () => {
    const cmd = command('remove', { uid: 'c' })
    expect(check(cmd, ['add', 'skip'])).toBe('remove')
    expect(check(cmd, ['remove'])).toBeUndefined()
  })

  it('needs `skip` too for the item that is playing', () => {
    const cmd = command('remove', { uid: 'a' })
    expect(check(cmd, ['remove'])).toBe('skip')
    expect(check(cmd, ['remove', 'skip'])).toBeUndefined()
  })
})

describe('checkCommand: next because the item ended', () => {
  const ended = command('next', { endedUid: 'a' })

  it('lets anyone report it once the room is at the end', () => {
    expect(check(ended, [], at(99))).toBeUndefined()
    // The catalog rounds durations, so a real file may end a bit earlier.
    expect(check(ended, [], at(92))).toBeUndefined()
  })

  it('needs `skip` when the room is nowhere near the end', () => {
    expect(check(ended, [], at(20))).toBe('skip')
    expect(check(ended, ['skip'], at(20))).toBeUndefined()
  })

  it('needs `skip` when the length is unknown', () => {
    const playback = { ...at(500), uid: 'b' }
    expect(check(command('next', { endedUid: 'b' }), [], playback)).toBe('skip')
  })
})

it('checks every fixed permission of a command', () => {
  expect(check(command('play', { position: 3 }), ['play'])).toBe('seek')
  expect(check(command('pause'), ['play'])).toBeUndefined()
})

describe('replacing what plays', () => {
  it('needs both adding and picking', () => {
    expect(
      staticPermissions(command('enqueue', { items: [], position: 'now' }))
    ).toEqual(['add', 'pick'])
  })
})
