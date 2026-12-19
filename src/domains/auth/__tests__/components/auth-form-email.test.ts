/**
 * `isFieldValid` email verdicts: shape rules, surrounding whitespace and
 * adversarial inputs that must stay linear.
 *
 * @module domains/auth/__tests__/components/auth-form-email
 */
import { describe, expect, it } from 'vitest'
import { isFieldValid } from '@auth/components/auth-form/helpers'

const verdict = (email: string): boolean =>
  isFieldValid('login', 'email', {
    name: '',
    email,
    password: '',
    confirmPassword: '',
  })

const CASES: Array<[string, boolean]> = [
  ['hana@example.com', true],
  ['a@b.c', true],
  ['a@b', false],
  ['a@.b', false],
  ['a@b.', false],
  ['a@b..c', true],
  ['a@..', false],
  ['a@.', false],
  ['a@..b', true],
  ['a@b..', true],
  ['a@.b.', false],
  ['a@b.c.d', true],
  ['@b.c', false],
  ['a@.c', false],
  ['a@', false],
  ['@', false],
  ['@@', false],
  ['a@@b.c', false],
  ['a@b@c.d', false],
  ['a@b.c@', false],
  ['a b@c.d', false],
  ['a@b c.d', false],
  ['a@b.c d', false],
  ['a@b.c\nd', false],
  ['a\n@b.c', false],
  ['a@b.c\n', true],
  ['\ta@b.c\t', true],
  [' a@b.c ', true],
  ['a @b.c', false],
  ['a@b .c', false],
  ['jörg@münchen.de', true],
  ['日本@例.テスト', true],
  ['a@b.😀', true],
  ['x'.repeat(100_000), false],
  [`${'x'.repeat(100_000)}@b.c`, true],
  [`a@${'.'.repeat(50_000)}`, true],
  [`a@${'b'.repeat(50_000)}.c`, true],
  [`a@${'b.'.repeat(50_000)}`, true],
  [`a@${'b'.repeat(50_000)}`, false],
  ['', false],
  [' ', false],
  ['.', false],
  ['a.b@c.d', true],
  ['.a@b.c', true],
  ['a@b.c.', true],
  ['a@-b.c', true],
]

describe('auth form email validation', () => {
  it.each(CASES.map(([email, valid]) => [email.slice(0, 40), email, valid]))(
    'verdict for %j',
    (_label, email, valid) => {
      expect(verdict(email as string)).toBe(valid)
    }
  )
})
