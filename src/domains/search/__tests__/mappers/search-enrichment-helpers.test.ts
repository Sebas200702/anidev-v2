/**
 * Tests for the pure catalog search enrichment helpers.
 *
 * @module domains/search/__tests__/mappers/search-enrichment-helpers
 */
import { describe, expect, it } from 'vitest'
import {
  pickVoiceActors,
  toCastRoleLabel,
  toIsoBirthday,
  toStaffKind,
} from '@search/mappers/search-enrichment'

describe('pickVoiceActors images', () => {
  it('adds the portrait of a voice actor with a staff id', () => {
    const [actor] = pickVoiceActors([
      { name: 'Tanezaki, Atsumi', language: 'Japanese', staffId: 7 },
    ])
    expect(actor?.imageUrl).toContain('7')
  })

  it('leaves it out when the row has no staff id', () => {
    const [actor] = pickVoiceActors([{ name: 'A', language: 'Japanese' }])
    expect(actor).toEqual({ name: 'A', language: 'Japanese' })
  })
})

describe('toCastRoleLabel', () => {
  it.each([
    [0, 'Main'],
    [1, 'Supporting'],
    [2, 'Background'],
    [null, null],
  ] as const)('maps rank %s to %s', (rank, label) => {
    expect(toCastRoleLabel(rank)).toBe(label)
  })
})

describe('pickVoiceActors', () => {
  it('lists Japanese first, then English, without other dubs', () => {
    expect(
      pickVoiceActors([
        { name: 'Rodak, Mallorie', language: 'English' },
        { name: 'Dupont, Marie', language: 'French' },
        { name: 'Tanezaki, Atsumi', language: 'Japanese' },
      ])
    ).toEqual([
      { name: 'Tanezaki, Atsumi', language: 'Japanese' },
      { name: 'Rodak, Mallorie', language: 'English' },
    ])
  })

  it('deduplicates by name and caps at two', () => {
    expect(
      pickVoiceActors([
        { name: 'A', language: 'Japanese' },
        { name: 'A', language: 'English' },
        { name: 'B', language: 'English' },
        { name: 'C', language: 'English' },
      ])
    ).toEqual([
      { name: 'A', language: 'Japanese' },
      { name: 'B', language: 'English' },
    ])
  })
})

describe('toIsoBirthday', () => {
  it.each([
    ['1990-09-27', '1990-09-27'],
    ['1981', null],
    ['1989-11', null],
    ['1990-02-31', null],
    [null, null],
  ])('parses %s as %s', (raw, iso) => {
    expect(toIsoBirthday(raw)).toBe(iso)
  })
})

describe('toStaffKind', () => {
  it.each([
    [182, 40, 'voice-actor'],
    [5, 5, 'voice-actor'],
    [0, 12, 'staff'],
    [0, 0, 'staff'],
  ] as const)(
    'voiceRoles %s / credits %s → %s',
    (voiceRoles, credits, kind) => {
      expect(toStaffKind(voiceRoles, credits)).toBe(kind)
    }
  )
})
