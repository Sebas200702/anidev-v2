/**
 * Unit tests for the parent entity card helpers.
 *
 * @module domains/player/__tests__/components/parent-entity-card
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  getEntityCopy,
  getEntitySynopsis,
} from '@player/components/parent-entity-card/helpers'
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

describe('ParentEntityCard title language hooks', () => {
  it('emits data-title-en and data-title-ja on its title element', () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        'src/domains/player/components/parent-entity-card/parent-entity-card.astro'
      ),
      'utf8'
    )
    expect(source).toContain('data-title-en={titleEnglish || undefined}')
    expect(source).toContain('data-title-ja={titleJapanese || undefined}')
  })
})
