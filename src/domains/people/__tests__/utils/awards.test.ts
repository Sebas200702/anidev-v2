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

const award = (name: string, ...years: number[]) => ({
  name,
  wins: years.map((year) => ({ year })),
})

describe('groupAwards', () => {
  it('makes one card per body with the wins of each category', () => {
    expect(
      groupAwards([
        award('Annie Award for Directing in a Feature Production', 2003),
        award('Annie Award'),
      ])
    ).toEqual([
      {
        title: 'Annie Award',
        kind: 'trophy',
        count: 2,
        wins: [],
        categories: [
          {
            name: 'Directing in a Feature Production',
            wins: [{ year: 2003 }],
          },
        ],
      },
    ])
  })

  it('orders by most wins, then the most recent year', () => {
    const titles = groupAwards([
      award('Golden Bear', 2002),
      award('Asahi Prize', 2010),
      award('Inkpot Award'),
      award('Kikuchi Kan Prize', 1990, 1991),
    ]).map((group) => group.title)
    expect(titles).toEqual([
      'Kikuchi Kan Prize',
      'Asahi Prize',
      'Golden Bear',
      'Inkpot Award',
    ])
  })

  it('joins Award and Awards of one body under the singular', () => {
    expect(
      groupAwards([
        award('Saturn Awards'),
        award('Saturn Award for Best Actress'),
      ])[0]
    ).toMatchObject({ title: 'Saturn Award', count: 2 })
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
    expect(groupAwards([award(value)])[0].kind).toBe(kind)
  })
})
