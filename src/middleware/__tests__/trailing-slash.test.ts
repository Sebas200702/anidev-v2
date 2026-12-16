/**
 * Tests for the trailing-slash 301 redirect.
 *
 * @module middleware/__tests__/trailing-slash
 */
import { describe, expect, it } from 'vitest'
import { resolveTrailingSlashRedirect } from '@middleware/trailing-slash'

const run = (pathname: string, search = '', method = 'GET') =>
  resolveTrailingSlashRedirect({ method, pathname, search })

describe('resolveTrailingSlashRedirect', () => {
  it('301s a trailing-slash page to the slash-less path', () => {
    const res = run('/anime/1/cowboy-bebop/')

    expect(res?.status).toBe(301)
    expect(res?.headers.get('Location')).toBe('/anime/1/cowboy-bebop')
    expect(res?.headers.get('Cache-Control')).toBe('public, max-age=3600')
  })

  it('preserves the query string', () => {
    expect(run('/search/', '?q=naruto&page=2')?.headers.get('Location')).toBe(
      '/search?q=naruto&page=2'
    )
  })

  it('collapses multiple trailing slashes', () => {
    expect(run('/anime/1///')?.headers.get('Location')).toBe('/anime/1')
  })

  it('redirects HEAD too', () => {
    expect(run('/anime/', '', 'HEAD')?.status).toBe(301)
  })

  it.each(['POST', 'PUT', 'DELETE'])('leaves %s untouched', (method) => {
    expect(run('/anime/1/', '', method)).toBeNull()
  })

  it('leaves the root untouched', () => {
    expect(run('/')).toBeNull()
  })

  it('leaves slash-less paths untouched', () => {
    expect(run('/anime/1/cowboy-bebop')).toBeNull()
  })

  it.each([
    '/api/user/',
    '/media/x/',
    '/og/anime/1/',
    '/_astro/chunk/',
    '/_image/',
    '/sitemaps/anime/',
  ])('skips the excluded prefix %s', (pathname) => {
    expect(run(pathname)).toBeNull()
  })

  it('skips paths with a file extension', () => {
    expect(run('/robots.txt/')).toBeNull()
  })
})
