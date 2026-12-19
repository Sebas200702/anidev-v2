/**
 * Tests for the optimistic session cookie check.
 *
 * @module middleware/__tests__/session-cookies
 */
import { describe, expect, it } from 'vitest'
import { hasAuthCookie } from '@middleware/session-cookies'

describe('hasAuthCookie', () => {
  it.each([
    'better-auth.session_token=abc',
    '__Secure-better-auth.session_token=abc',
    'a=1; better-auth.session_token=abc; b=2',
  ])('detects the Better Auth session cookie in %s', (header) => {
    expect(hasAuthCookie(header)).toBe(true)
  })

  it.each([
    null,
    '',
    'theme=dark',
    'x_session_token=abc',
    'a=session_token=b',
    'better-auth.session_token=',
  ])('ignores unrelated or empty cookies: %s', (header) => {
    expect(hasAuthCookie(header)).toBe(false)
  })
})
