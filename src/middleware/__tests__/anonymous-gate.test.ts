/**
 * Tests for the account-only gate path normalization: every spelling Astro
 * routes to an account-only handler must stay gated.
 *
 * @module middleware/__tests__/anonymous-gate
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import {
  isAccountOnlyRoute,
  normalizeRoutePath,
} from '@middleware/anonymous-gate'

const GATED: ReadonlyArray<[string, string]> = [
  ['PUT', '/api/auth/password'],
  ['GET', '/api/auth/sessions'],
  ['DELETE', '/api/auth/sessions/s1'],
  ['POST', '/api/auth/verify-email'],
  ['POST', '/api/auth/verify-email/send'],
  ['POST', '/api/auth/link/google'],
  ['POST', '/api/user'],
  ['POST', '/api/user/lists/import'],
  ['PATCH', '/api/user/u1'],
  ['PATCH', '/api/user/u1/preferences'],
  ['PUT', '/api/user/u1/avatar'],
  ['POST', '/api/party-rooms'],
  ['POST', '/api/party-rooms/ABCDEFGH/join'],
]

const variants = (path: string): string[] => [
  path.replace('/sessions', '/s%65ssions').replace('/password', '/passw%6Frd'),
  path.replace('/api/', '/%61pi/'),
  path.replace('/api/', '/api//'),
  path.replace('/api/', '//api/'),
  path.replace('/api/', '/API/'),
  `${path}/`,
  path.replace('/api/', '/%2561pi/'),
  path.replace(/(\w)$/, (c) => `%${c.charCodeAt(0).toString(16)}`),
]

describe('isAccountOnlyRoute', () => {
  it.each(GATED)('gates %s %s plain', (method, path) => {
    expect(isAccountOnlyRoute(path, method)).toBe(true)
  })

  it.each(GATED)('gates every encoded variant of %s %s', (method, path) => {
    for (const variant of variants(path)) {
      expect(isAccountOnlyRoute(variant, method), variant).toBe(true)
    }
  })

  it('gates double-encoded segments the way Astro decodes them', () => {
    expect(isAccountOnlyRoute('/api/auth/s%2565ssions', 'GET')).toBe(true)
  })

  it('gates an encoded user id segment', () => {
    expect(isAccountOnlyRoute('/api/user/%75%31', 'PATCH')).toBe(true)
    expect(isAccountOnlyRoute('/api/user/u%31/preferences', 'PATCH')).toBe(true)
  })

  it('does not treat an encoded feature segment as a user id', () => {
    expect(isAccountOnlyRoute('/api/user/%71ueue', 'PUT')).toBe(false)
    expect(isAccountOnlyRoute('/api/user/WATCH-progress', 'PUT')).toBe(false)
  })

  it('keeps profile reads and feature writes open', () => {
    expect(isAccountOnlyRoute('/api/user/u1', 'GET')).toBe(false)
    expect(isAccountOnlyRoute('/api/user/%75%31', 'GET')).toBe(false)
    expect(isAccountOnlyRoute('/api/user/queue', 'PUT')).toBe(false)
    expect(isAccountOnlyRoute('/api/auth/logout', 'POST')).toBe(false)
  })
})

describe('normalizeRoutePath', () => {
  it('decodes, collapses slashes, strips the trailing one and lowercases', () => {
    expect(normalizeRoutePath('//API//auth/s%65ssions//')).toBe(
      '/api/auth/sessions'
    )
  })

  it('keeps an encoded slash opaque, like decodeURI', () => {
    expect(normalizeRoutePath('/api/auth%2Fsessions')).toBe(
      '/api/auth%2fsessions'
    )
  })

  it('returns null for malformed encoding', () => {
    expect(normalizeRoutePath('/api/auth/%E0%A4%A')).toBeNull()
    expect(normalizeRoutePath('/api/%zz')).toBeNull()
  })

  it('returns null when the path stays encoded after ten decodes', () => {
    let segment = '%61'
    for (let i = 0; i < 12; i++) segment = segment.replace(/%/g, '%25')
    expect(normalizeRoutePath(`/api/auth/${segment}`)).toBeNull()
  })
})
