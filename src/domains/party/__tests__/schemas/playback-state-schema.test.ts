import { describe, expect, it } from 'vitest'
import { partyPlaybackStateSchema } from '@party/schemas'

const valid = {
  uid: 'item-1',
  status: 'playing',
  positionAt: { position: 12.5, wallClock: 1_800_000_000_000 },
  rate: 1,
}

describe('partyPlaybackStateSchema', () => {
  it('accepts a well-formed state', () => {
    expect(partyPlaybackStateSchema.safeParse(valid).success).toBe(true)
  })

  it('accepts no current item (uid null)', () => {
    const state = { ...valid, uid: null, status: 'idle' }
    expect(partyPlaybackStateSchema.safeParse(state).success).toBe(true)
  })

  it('rejects a negative position', () => {
    const state = {
      ...valid,
      positionAt: { ...valid.positionAt, position: -1 },
    }
    expect(partyPlaybackStateSchema.safeParse(state).success).toBe(false)
  })

  it('rejects a non-finite position', () => {
    const state = {
      ...valid,
      positionAt: { ...valid.positionAt, position: Number.POSITIVE_INFINITY },
    }
    expect(partyPlaybackStateSchema.safeParse(state).success).toBe(false)
  })

  it('rejects a zero or negative rate', () => {
    expect(
      partyPlaybackStateSchema.safeParse({ ...valid, rate: 0 }).success
    ).toBe(false)
    expect(
      partyPlaybackStateSchema.safeParse({ ...valid, rate: -1 }).success
    ).toBe(false)
  })

  it('rejects an empty status and an oversized uid', () => {
    expect(
      partyPlaybackStateSchema.safeParse({ ...valid, status: '' }).success
    ).toBe(false)
    expect(
      partyPlaybackStateSchema.safeParse({ ...valid, uid: 'x'.repeat(65) })
        .success
    ).toBe(false)
  })

  it('rejects unknown keys so a client cannot smuggle extra data', () => {
    const state = { ...valid, signedUrl: 'https://cdn/x?sig=1' }
    expect(partyPlaybackStateSchema.safeParse(state).success).toBe(false)
  })
})
