/**
 * @module domains/party/__tests__/utils/way-in.test
 */
import { wayIn } from '@party/utils/way-in'
import { describe, expect, it } from 'vitest'

describe('wayIn', () => {
  it('takes a guest through creating an account and back to the room', () => {
    expect(wayIn('ABCDEFGH', false)).toBe('/party/ABCDEFGH')
    expect(wayIn('ABCDEFGH', true)).toBe(
      '/register?callbackURL=%2Fparty%2FABCDEFGH'
    )
  })
})
