/**
 * Tests for {@link parseMalId}.
 *
 * @module domains/anime/__tests__/utils/parse-mal-id
 */
import { describe, expect, it } from 'vitest'
import { MAX_MAL_ID, parseMalId } from '@anime/utils/parse-mal-id'

describe('parseMalId', () => {
  it('accepts positive integers up to int32 max', () => {
    expect(parseMalId('1')).toBe(1)
    expect(parseMalId('5114')).toBe(5114)
    expect(parseMalId(String(MAX_MAL_ID))).toBe(2_147_483_647)
  })

  it.each([
    undefined,
    '',
    '0',
    '-1',
    '007',
    '1.5',
    '1e3',
    '0x10',
    ' 5',
    '5 ',
    'abc',
    '2147483648',
    '99999999999',
    '12345678901',
  ])('rejects %s', (raw) => {
    expect(parseMalId(raw)).toBeUndefined()
  })
})
