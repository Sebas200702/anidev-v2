import { describe, expect, it } from 'vitest'
import { isPlaybackCommand, partyCommandSchema } from '@party/schemas'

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

  it('accepts an opaque queue payload but never one carrying a URL', () => {
    expect(
      parse({
        ...base,
        type: 'queue',
        payload: { op: 'add', item: { kind: 'episode', resourceId: 'e1' } },
      }).success
    ).toBe(true)
    expect(
      parse({
        ...base,
        type: 'queue',
        payload: { op: 'add', item: { src: 'https://cdn.example/x?sig=1' } },
      }).success
    ).toBe(false)
    expect(
      parse({
        ...base,
        type: 'queue',
        payload: { nested: [{ deep: 'http://example.com' }] },
      }).success
    ).toBe(false)
  })

  it('caps the size of a queue payload', () => {
    const payload = { blob: 'x'.repeat(9000) }
    expect(parse({ ...base, type: 'queue', payload }).success).toBe(false)
  })

  it('tells playback commands from queue commands', () => {
    const play = parse({ ...base, type: 'play' })
    const queue = parse({ ...base, type: 'queue', payload: { op: 'clear' } })
    expect(play.success && isPlaybackCommand(play.data)).toBe(true)
    expect(queue.success && isPlaybackCommand(queue.data)).toBe(false)
  })
})
