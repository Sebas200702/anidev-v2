/**
 * The `/api/playlists` public prefix must not widen to look-alike paths nor to
 * the owner routes, which stay session-gated.
 *
 * @module pages/api/__tests__/playlists-public-prefix
 */
import { describe, expect, it } from 'vitest'
import { isPublicRoute } from '@config/public-routes'

describe('/api/playlists public prefix', () => {
  it.each(['/api/playlists', '/api/playlists/7', '/api/playlists/7/like'])(
    '%s is public',
    (path) => {
      expect(isPublicRoute(path)).toBe(true)
    }
  )

  it.each([
    '/api/playlistsX',
    '/api/playlists-admin',
    '/api/playlists.json',
    '/api/playlist',
    '/api/user/playlists',
    '/api/user/playlists/7/tracks',
    '/api/user/playlists/7/duplicate',
    '/x/api/playlists',
  ])('%s is not public', (path) => {
    expect(isPublicRoute(path)).toBe(false)
  })
})
