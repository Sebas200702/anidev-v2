import { describe, expect, it } from 'vitest'
import { isOtherMedium } from '@news/utils/other-medium'

describe('news of something that is not the drawn work', () => {
  it.each([
    [
      'Live-Action City Hunter 2 Film to Stream on Netflix on April 10',
      'City Hunter 2',
    ],
    [
      'Fate/Extra Record Game Unveils Opening Sequence, Theme Song',
      'Fate/Extra Record',
    ],
    ['Foo Anime Gets Live-Action Series', 'Foo'],
    ['Foo Manga Gets Stage Play in May', 'Foo'],
  ])('is told by its headline: %s', (title, work) => {
    expect(isOtherMedium([title], [work])).toBe(true)
  })

  it.each([
    ["'Jack-of-All-Trades, Party of None' Anime's 2nd Season Debuts", 'Jack'],
    ['No Game No Life Season 2 Announced', 'No Game No Life'],
    ['Uma Musume Game Gets New TV Anime', 'Uma Musume'],
    [
      "Laid-Back Camp Season 4's Updated Visual Unveils April 1 Debut",
      'Laid-Back Camp',
    ],
    ['Foo Anime Announces Stage Event', 'Foo'],
  ])('is not seen where there is none: %s', (title, work) => {
    expect(isOtherMedium([title], [work])).toBe(false)
  })
})
