import { withoutPastTeam } from '@news/utils/past-team'
import { describe, expect, it } from 'vitest'

const read = (paragraphs: string[], season: string | null = null) =>
  withoutPastTeam([{ number: 1, paragraphs }], ['new-season'], season)[0]
    .paragraphs

describe('withoutPastTeam', () => {
  it('drops the staff list of the season that ran, keeping the rest', () => {
    expect(
      read([
        'Season 2 premiered on October 3, 2026. The main staff included:',
        'Director: Ayataka Tanemura',
        'Animation Production: Studio Pierrot',
        'Gakuto Kajiwara as Asta',
      ])
    ).toEqual([
      'Season 2 premiered on October 3, 2026.',
      '',
      '',
      'Gakuto Kajiwara as Asta',
    ])
  })

  it.each([
    'Studio Pierrot returned to animate the season.',
    'Daisuke Sako took over as director from Yuichiro Yano.',
    'The rest of the main staff retained their roles from the first season.',
    'Telecom Animation Film animated the first season.',
    'In our interview with Season 2 director Daisuke Sako, he spoke.',
    'The original anime by Studio Pierrot ran for 170 episodes.',
  ])('drops %s', (sentence) => {
    expect(read([sentence, 'No date was announced.'])).toEqual([
      '',
      'No date was announced.',
    ])
  })

  it.each([
    'Daisuke Sako took over as director for the third season.',
    'Studio Pierrot animated the first season and will return.',
    'The main staff includes:',
  ])('keeps %s', (sentence) => {
    expect(read([sentence], '3')).toEqual([sentence])
  })

  it('leaves other news as it is', () => {
    const pages = [{ number: 1, paragraphs: ['Sako took over as director.'] }]
    expect(withoutPastTeam(pages, ['staff'], null)).toEqual(pages)
  })
})
