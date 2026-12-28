/**
 * Tests for the pure catalog search enrichment helpers.
 *
 * @module domains/search/__tests__/mappers/search-enrichment-helpers
 */
import { describe, expect, it } from 'vitest'
import {
  toCastRoleLabel,
  toIsoBirthday,
  toStaffKind,
} from '@search/mappers/search-enrichment'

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
