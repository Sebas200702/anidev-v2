import { describe, expect, it } from 'vitest'
import { isPublicRoute } from '@config/public-routes'

describe('Open Graph images are public', () => {
  it.each(['/og/default.png', '/og/anime/1.png', '/og/anime/1/characters.png'])(
    'serves %s without a session',
    (path) => {
      expect(isPublicRoute(path)).toBe(true)
    }
  )
})
