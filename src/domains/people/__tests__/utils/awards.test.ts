import { describe, expect, it } from 'vitest'
import { groupAwards, splitAward } from '@people/utils/awards'

describe('splitAward', () => {
  it.each([
    [
      'Annie Award for Directing in a Feature Production',
      'Annie Award',
      'Directing in a Feature Production',
    ],
    [
      'Golden Lion for Lifetime Achievement',
      'Golden Lion',
      'Lifetime Achievement',
    ],
    ['Blue Ribbon Awards for Best Actor', 'Blue Ribbon Awards', 'Best Actor'],
    ['Seiyu Awards Merit Award', 'Seiyu Awards', 'Merit'],
    ['Seiyu Awards: Best Personality', 'Seiyu Awards', 'Best Personality'],
    ['AMD Award - Excellence Award', 'AMD Award', 'Excellence'],
    ['Tokyo Anime Award Best Director', 'Tokyo Anime Award', 'Best Director'],
    ['29th Japan Academy Prize', 'Japan Academy Prize', '29th edition'],
    ['1999 Teen Choice Awards', 'Teen Choice Awards', '1999'],
    [
      "Elan d'or Award for Newcomer of the Year",
      "Elan d'or Award",
      'Newcomer of the Year',
    ],
    [
      'Bob Morane award for best short story',
      'Bob Morane award',
      'Best short story',
    ],
  ])('splits %s', (value, body, category) => {
    expect(splitAward(value)).toEqual({ body, category })
  })

  it.each([
    'Golden Bear',
    'Star on Hollywood Walk of Fame',
    'Kikuta Kazuo engeki shō',
    'The Order of the Rising Sun, Gold Rays with Rosette',
    'Medal with Purple Ribbon',
    'Medal for works on the first general census',
    'Grand Prize for the Best Novels of the Half-Century',
    'Yubari International Fantastic Film Festival for Max Factor Beauty Spirit',
  ])('keeps %s whole', (value) => {
    expect(splitAward(value)).toEqual({ body: value })
  })
})

describe('groupAwards', () => {
  it('makes one card per body, those with several categories first', () => {
    expect(
      groupAwards([
        'Golden Bear',
        'Annie Award for Directing in a Feature Production',
        'Annie Award for Writing in a Feature Production',
      ])
    ).toEqual([
      {
        title: 'Annie Award',
        kind: 'trophy',
        count: 2,
        categories: [
          'Directing in a Feature Production',
          'Writing in a Feature Production',
        ],
      },
      { title: 'Golden Bear', kind: 'trophy', count: 1, categories: [] },
    ])
  })

  it('joins Award and Awards of one body under the singular', () => {
    expect(
      groupAwards(['Saturn Awards', 'Saturn Award for Best Actress'])
    ).toEqual([
      {
        title: 'Saturn Award',
        kind: 'trophy',
        count: 2,
        categories: ['Best Actress'],
      },
    ])
  })

  it.each([
    ['Medal with Purple Ribbon', 'medal'],
    ['Person of Cultural Merit', 'medal'],
    ['Chevalier des Arts et des Lettres', 'medal'],
    ['Order of Culture', 'medal'],
    ['Star on Hollywood Walk of Fame', 'star'],
    ['Science Fiction and Fantasy Hall of Fame', 'star'],
    ['Golden Lion', 'trophy'],
    ['Damon Knight Memorial Grand Master Award', 'trophy'],
    ['Gold Medal award', 'medal'],
  ])('reads the kind of %s', (value, kind) => {
    expect(groupAwards([value])[0].kind).toBe(kind)
  })
})
