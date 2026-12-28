/**
 * Tests for the public-route allowlist.
 *
 * @module config/__tests__/public-routes
 * @remarks
 * Prefix matching is the contract the auth middleware relies on, so both the
 * exact match and the nested case are asserted, along with the routes that must
 * stay behind a session.
 */
import { describe, expect, it } from 'vitest'
import { isPublicRoute, publicRoutes } from '@config/public-routes'

describe('isPublicRoute', () => {
  it('accepts an exact listed route', () => {
    for (const route of publicRoutes) {
      expect(isPublicRoute(route)).toBe(true)
    }
  })

  it('accepts a path nested under a listed prefix', () => {
    expect(isPublicRoute('/api/anime/carousel')).toBe(true)
    expect(isPublicRoute('/media/anime/1/poster/large')).toBe(true)
  })

  it('exposes the song pages the music cards open', () => {
    expect(isPublicRoute('/music/12476')).toBe(true)
  })

  it('exposes the component showcase', () => {
    expect(isPublicRoute('/showcase')).toBe(true)
  })

  it('exposes the SEO files and the producer API to anonymous crawlers', () => {
    expect(isPublicRoute('/sitemap.xml')).toBe(true)
    expect(isPublicRoute('/sitemaps/anime-1.xml')).toBe(true)
    expect(isPublicRoute('/robots.txt')).toBe(true)
    expect(isPublicRoute('/api/producers/1/anime')).toBe(true)
  })

  it('exposes the Google sign-in flow but not account linking', () => {
    expect(isPublicRoute('/api/auth/sign-in/google')).toBe(true)
    expect(isPublicRoute('/api/auth/callback/google')).toBe(true)
    expect(isPublicRoute('/api/auth/link/google')).toBe(false)
  })

  it('exposes the character and people API', () => {
    expect(isPublicRoute('/api/characters/1/appearances')).toBe(true)
    expect(isPublicRoute('/api/people/1/voices')).toBe(true)
  })

  it('exposes the catalog search but not the search history', () => {
    expect(isPublicRoute('/api/search')).toBe(true)
    expect(isPublicRoute('/api/search-history')).toBe(false)
  })

  it('exposes the design system', () => {
    expect(isPublicRoute('/design-system')).toBe(true)
  })

  it('rejects a path that only shares a prefix string', () => {
    expect(isPublicRoute('/showcase-private')).toBe(false)
    expect(isPublicRoute('/design-system-guide')).toBe(false)
    expect(isPublicRoute('/api/animexyz')).toBe(false)
  })

  it('rejects routes that require a session', () => {
    expect(isPublicRoute('/api/search-history')).toBe(false)
    expect(isPublicRoute('/profile')).toBe(false)
  })

  it('exposes playlist reads but keeps the owner API behind a session', () => {
    expect(isPublicRoute('/api/playlists')).toBe(true)
    expect(isPublicRoute('/api/playlists/7')).toBe(true)
    expect(isPublicRoute('/api/user/playlists')).toBe(false)
    expect(isPublicRoute('/api/user/playlists/7/tracks')).toBe(false)
  })

  it('exposes the profile gallery catalog endpoint to guests', () => {
    expect(isPublicRoute('/api/profile-gallery')).toBe(true)
  })

  it('serves the product landing without a session', () => {
    expect(isPublicRoute('/welcome')).toBe(true)
  })
})
