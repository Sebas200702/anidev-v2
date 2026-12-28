import { describe, expect, it } from 'vitest'
import {
  buildCastHref,
  CAST_PAGE_SIZE,
  getCastPage,
} from '@anime/components/anime-cast/paging'
import type { AnimeCharacter } from '@anime/types'

const person = { malId: 5, name: 'Park, Romi', imageUrl: null }
// Only the last character has an English voice.
const cast = Array.from({ length: CAST_PAGE_SIZE * 2 + 3 }, (_, index) => ({
  malId: index + 1,
  name: `Character ${index + 1}`,
  voiceActors: [
    { language: 'Japanese', person },
    ...(index === CAST_PAGE_SIZE * 2 + 2
      ? [{ language: 'English', person }]
      : []),
  ],
})) as unknown as AnimeCharacter[]
const read = (query: string) => getCastPage(cast, new URLSearchParams(query))

describe('getCastPage', () => {
  it('shows one page and reaches every character through the pages', () => {
    const first = read('')
    expect(first.shown).toHaveLength(CAST_PAGE_SIZE)
    expect(first.pageCount).toBe(3)
    const all = [1, 2, 3].flatMap((page) => read(`page=${page}`).shown)
    expect(all).toEqual(cast)
  })

  it('clamps a page out of range or malformed', () => {
    expect(read('page=99').page).toBe(3)
    expect(read('page=abc').page).toBe(1)
  })

  it('offers and applies languages of the whole cast, not of the page', () => {
    const { languages, language } = read('lang=english')
    expect(languages.map(({ id, count }) => [id, count])).toEqual([
      ['japanese', cast.length],
      ['english', 1],
    ])
    expect(language?.id).toBe('english')
    expect(read('lang=nope').language?.id).toBe('japanese')
  })

  it('links pages and languages with a query, so no script claims them', () => {
    expect(buildCastHref(1)).toBe('?page=1#characters')
    expect(buildCastHref(3, 'english')).toBe('?page=3&lang=english#characters')
  })
})
