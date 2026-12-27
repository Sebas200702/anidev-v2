import { describe, expect, it } from 'vitest'
import { newsSlug } from '@news/utils/news-slug'

const VALID = /^[a-z0-9]+(-[a-z0-9]+)*$/

describe('newsSlug', () => {
  it.each([
    ["Frieren: Beyond Journey's End, 2.5!", 'frieren-beyond-journey-s-end-2-5'],
    ['Pokémon — Ōkami', 'pokemon-okami'],
    ['葬送のフリーレン', 'news'],
  ])('turns %s into %s', (title, slug) => {
    expect(newsSlug(title)).toBe(slug)
  })

  it('stays valid when cut', () => {
    const slug = newsSlug(`${'a'.repeat(79)} tail`)

    expect(slug.length).toBeLessThanOrEqual(80)
    expect(slug).toMatch(VALID)
  })

  it('cuts a long title at a word', () => {
    const slug = newsSlug(`${'word '.repeat(15)}unfinished ending`)

    expect(slug).toBe(Array(15).fill('word').join('-'))
  })

  it('cuts a single endless word', () => {
    expect(newsSlug('a'.repeat(200))).toBe('a'.repeat(80))
  })
})
