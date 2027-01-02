import { describe, expect, it } from 'vitest'
import { isNameless } from '@news/utils/news-meaning/parts'

describe('isNameless', () => {
  it.each([
    'Season 3 Cour 2',
    'the second cour',
    'The Final Season',
    'Season 3 Part II',
    '2nd season anime',
    'the third season, part 2',
  ])('is only a place in a series: %s', (name) => {
    expect(isNameless(name)).toBe(true)
  })

  it.each([
    'Mob Psycho 100',
    '86',
    '86 Season 2',
    '91 Days',
    'Part 5: Golden Wind',
    'Mushoku Tensei Season 3 Cour 2',
    'Four Seasons',
    '',
  ])('is a name: %s', (name) => {
    expect(isNameless(name)).toBe(false)
  })
})
