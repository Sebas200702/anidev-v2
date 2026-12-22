import {
  DEFAULT_ROLE_PERMISSIONS,
  PARTY_PERMISSIONS,
  levelsOf,
} from '@party/constants'
import {
  changedPermissions,
  resolvePermissions,
} from '@party/policies/permissions'
import { describe, expect, it } from 'vitest'

const room = DEFAULT_ROLE_PERMISSIONS

describe('resolvePermissions', () => {
  it('gives the host everything, whatever the room or the changes say', () => {
    const none = { dj: levelsOf('block'), listener: levelsOf('block') }
    expect(resolvePermissions('host', none, { play: 'block' })).toEqual(
      levelsOf('allow')
    )
  })

  it('starts a DJ with everything and a listener adding and asking', () => {
    expect(resolvePermissions('dj', room)).toEqual(levelsOf('allow'))
    expect(resolvePermissions('listener', room)).toEqual(
      levelsOf('block', { add: 'allow', play: 'ask', skip: 'ask' })
    )
  })

  it('applies one person’s changes on top of the role, both ways', () => {
    const levels = resolvePermissions('listener', room, {
      add: 'ask',
      skip: 'allow',
    })
    expect(levels).toMatchObject({ add: 'ask', skip: 'allow', play: 'ask' })
  })

  it('blocks what the stored room does not mention and drops the unknown', () => {
    const odd = { dj: {}, listener: { add: 'allow', fly: 'allow' } } as never
    const levels = resolvePermissions('listener', odd)
    expect(levels).toEqual(levelsOf('block', { add: 'allow' }))
    expect(Object.keys(levels)).toEqual([...PARTY_PERMISSIONS])
  })
})

describe('changedPermissions', () => {
  it('names only what differs from the role', () => {
    const changes = { add: 'allow', skip: 'allow', rate: 'ask' } as const
    expect(changedPermissions('listener', room, changes)).toEqual([
      'skip',
      'rate',
    ])
    expect(changedPermissions('listener', room, {})).toEqual([])
    expect(changedPermissions('host', room, { add: 'block' })).toEqual([])
  })
})
