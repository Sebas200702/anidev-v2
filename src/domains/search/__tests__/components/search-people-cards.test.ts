/**
 * Text of the search people and company cards, and the parts they are on.
 *
 * @module domains/search/__tests__/components/search-people-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getCharacterAppearance } from '@search/components/search-character-card/helpers'
import { getPersonFacts } from '@search/components/search-person-card/helpers'
import { getCompanyFacts } from '@search/components/search-producer-card/helpers'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src/domains/search', path), 'utf8')

describe('getCharacterAppearance', () => {
  const anime = { malId: 1, title: 'Jujutsu Kaisen' }

  it('counts the other appearances after the main anime', () => {
    expect(getCharacterAppearance(anime, 9)).toBe('Jujutsu Kaisen +8')
    expect(getCharacterAppearance(anime, 1)).toBe('Jujutsu Kaisen')
  })

  it('is undefined without an anime', () => {
    expect(getCharacterAppearance(null, 0)).toBeUndefined()
  })
})

describe('getPersonFacts', () => {
  it('gives an artist the word Artist and the songs only', () => {
    expect(
      getPersonFacts({ type: 'artists', meta: '95 SONGS · 11 ANIME' })
    ).toEqual({ kind: 'Artist', count: '95 SONGS' })
  })

  it('gives staff the kind and the role or credit count', () => {
    expect(
      getPersonFacts({
        type: 'staff',
        tag: 'VOICE ACTOR',
        meta: '576 roles · b. 1990-09-27',
      })
    ).toEqual({ kind: 'Voice actor', count: '576 roles' })
    expect(
      getPersonFacts({ type: 'staff', tag: 'STAFF', meta: '3 credits' })
    ).toEqual({ kind: 'Staff', count: '3 credits' })
    expect(getPersonFacts({ type: 'staff', meta: 'b. 1990' })).toEqual({
      kind: 'Staff',
      count: undefined,
    })
  })
})

describe('getCompanyFacts', () => {
  it('reads the kind and the title count of a company row', () => {
    expect(
      getCompanyFacts({ tag: 'STUDIO', meta: 'EST. APR, 1957 · 1,005 TITLES' })
    ).toEqual({ kind: 'STUDIO', count: '1,005 TITLES' })
    expect(getCompanyFacts({ tag: 'MAGAZINE', meta: '1,137 MANGA' })).toEqual({
      kind: 'MAGAZINE',
      count: '1,137 MANGA',
    })
    expect(getCompanyFacts({ meta: '' })).toEqual({
      kind: undefined,
      count: undefined,
    })
  })
})

describe('character search cards', () => {
  it('show the character alone, in both views', () => {
    for (const file of [
      'components/search-character-card/search-character-card.astro',
      'components/search-character-card/search-character-row.astro',
    ]) {
      expect(read(file)).not.toContain('voiceActors')
    }
    const results = read('components/search-results/search-results.astro')
    expect(results).toContain('<ResultsList')
    const list = read('components/search-results/results-list.astro')
    expect(list).toContain('<SearchCharacterRow')
    expect(list).toContain('<SearchPersonRow')
    // Studios and magazines: logo tiles, and rows in the list view.
    expect(results).toContain('list: SearchProducerCard')
    expect(list).toContain('<SearchProducerRow')
  })
})
