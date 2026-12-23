import { describe, expect, it } from 'vitest'
import { partyCommandSchema } from '@party/schemas'

const parse = (command: unknown) => partyCommandSchema.safeParse(command)
const base = { id: 'cmd-1', baseRevision: 3 }

describe('partyCommandSchema', () => {
  it('accepts every playback command', () => {
    for (const command of [
      { ...base, type: 'play' },
      { ...base, type: 'play', payload: { position: 12.5 } },
      { ...base, type: 'pause' },
      { ...base, type: 'seek', payload: { position: 90 } },
      { ...base, type: 'rate', payload: { rate: 1.25 } },
      { ...base, type: 'setCurrent', payload: { uid: 'item-1' } },
      { ...base, type: 'setCurrent', payload: { uid: null } },
    ]) {
      expect(parse(command).success).toBe(true)
    }
  })

  it('requires the payload each command needs', () => {
    expect(parse({ ...base, type: 'seek' }).success).toBe(false)
    expect(parse({ ...base, type: 'rate', payload: {} }).success).toBe(false)
    expect(parse({ ...base, type: 'setCurrent' }).success).toBe(false)
  })

  it('rejects bad ids, revisions, positions and rates', () => {
    expect(parse({ ...base, id: '', type: 'pause' }).success).toBe(false)
    expect(parse({ ...base, id: 'x'.repeat(65), type: 'pause' }).success).toBe(
      false
    )
    expect(parse({ ...base, baseRevision: -1, type: 'pause' }).success).toBe(
      false
    )
    expect(
      parse({ ...base, type: 'seek', payload: { position: -1 } }).success
    ).toBe(false)
    expect(parse({ ...base, type: 'rate', payload: { rate: 0 } }).success).toBe(
      false
    )
  })

  it('rejects unknown types and unknown keys', () => {
    expect(parse({ ...base, type: 'explode' }).success).toBe(false)
    expect(parse({ ...base, type: 'pause', isHost: true }).success).toBe(false)
  })

  it('tolerates the client actorId and issuedAt (the server ignores them)', () => {
    expect(
      parse({ ...base, type: 'pause', actorId: 'u1', issuedAt: 1_700_000_000 })
        .success
    ).toBe(true)
  })
})

describe('queue commands', () => {
  const queueItem = {
    uid: 'u-1',
    kind: 'music',
    resourceId: 'music:7',
    title: 'Opening',
    payload: { musicId: 7 },
  }

  it('accepts every queue command', () => {
    for (const command of [
      { ...base, type: 'enqueue', payload: { items: [queueItem] } },
      {
        ...base,
        type: 'enqueue',
        payload: { items: [queueItem], position: 'next' },
      },
      { ...base, type: 'remove', payload: { uid: 'u-1' } },
      { ...base, type: 'move', payload: { uid: 'u-1', toIndex: 0 } },
      { ...base, type: 'clear' },
      { ...base, type: 'next' },
      { ...base, type: 'previous' },
    ]) {
      expect(parse(command).success).toBe(true)
    }
  })

  it('rejects malformed queue commands', () => {
    expect(
      parse({ ...base, type: 'enqueue', payload: { items: [] } }).success
    ).toBe(false)
    expect(
      parse({
        ...base,
        type: 'enqueue',
        payload: { items: Array.from({ length: 101 }, () => queueItem) },
      }).success
    ).toBe(false)
    expect(
      parse({
        ...base,
        type: 'enqueue',
        payload: { items: [queueItem], position: 'start' },
      }).success
    ).toBe(false)
    expect(parse({ ...base, type: 'remove' }).success).toBe(false)
    expect(
      parse({ ...base, type: 'move', payload: { uid: 'u', toIndex: -1 } })
        .success
    ).toBe(false)
    expect(parse({ ...base, type: 'queue', payload: {} }).success).toBe(false)
  })

  it('takes the ended item in next, and nothing else', () => {
    const next = { ...base, type: 'next' }
    expect(parse({ ...next, payload: { endedUid: 'u-1' } }).success).toBe(true)
    expect(parse({ ...next, payload: {} }).success).toBe(false)
  })

  it('never lets a client claim who added an item', () => {
    const items = [{ ...queueItem, addedBy: 'someone' }]
    expect(
      parse({ ...base, type: 'enqueue', payload: { items } }).success
    ).toBe(false)
  })
})
