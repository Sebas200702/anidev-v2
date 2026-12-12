import { describe, expect, it } from 'vitest'
import { partyCommandSchema, requiredAction } from '@party/schemas'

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

  it('maps each command to the permission it needs', () => {
    const action = (type: string, payload?: unknown) => {
      const result = parse(
        payload === undefined ? { ...base, type } : { ...base, type, payload }
      )
      return result.success ? requiredAction(result.data) : 'invalid'
    }
    expect(action('play')).toBe('controlPlayback')
    expect(action('setCurrent', { uid: null })).toBe('controlPlayback')
    expect(action('next')).toBe('controlPlayback')
    expect(action('previous')).toBe('controlPlayback')
    expect(action('clear')).toBe('editQueue')
    expect(action('remove', { uid: 'u' })).toBe('editQueue')
    expect(action('move', { uid: 'u', toIndex: 1 })).toBe('editQueue')
    expect(action('enqueue', { items: [queueItem] })).toBe('editQueue')
  })
})
