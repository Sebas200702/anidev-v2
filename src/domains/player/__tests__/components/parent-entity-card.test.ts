/**
 * Unit tests for the parent entity card helpers.
 *
 * @module domains/player/__tests__/components/parent-entity-card
 */
import {
  getEntityCopy,
  getEntitySynopsis,
} from '@player/components/ParentEntityCard/helpers'
import { describe, expect, it } from 'vitest'

describe('getEntityCopy', () => {
  it.each([
    ['anime', 'From the anime', 'View anime', 'anime-poster'],
    ['manga', 'From the manga', 'View manga', 'manga-cover'],
    ['artist', 'From the artist', 'View artist', 'staff-photo'],
  ] as const)('%s reads "%s" / "%s"', (kind, kicker, cta, placeholder) => {
    expect(getEntityCopy(kind)).toEqual({ kicker, cta, placeholder })
  })
})

describe('getEntitySynopsis', () => {
  it('trims a synopsis', () => {
    expect(getEntitySynopsis('  Frieren travels.  ')).toBe('Frieren travels.')
  })

  it.each([undefined, null, '', '   '])(
    'hides an empty synopsis (%s)',
    (text) => {
      expect(getEntitySynopsis(text)).toBeUndefined()
    }
  )
})
