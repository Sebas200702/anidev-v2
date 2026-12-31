import { episodePage } from '@ai/__tests__/fixtures/new-episode-page'
import { page as castPage } from './full-article'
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

describe('a page that announces one new episode', () => {
  const given = (paragraphs: string[]) =>
    withoutPastTeam([{ number: 1, paragraphs }], [], null)[0].paragraphs
  const [head, news, other, team, songs, series] = episodePage.paragraphs

  it('goes to the author without what it tells of another', () => {
    expect(given(episodePage.paragraphs)).toEqual([
      head,
      news,
      '',
      '',
      '',
      series,
    ])
  })

  it.each([
    ['episodes', [head.replace('Episode', 'Episodes'), news, other, team]],
    ['no other title', [head, news, team, songs, series]],
    ['another to come', [head, news, other.replace('aired', 'will air')]],
    [
      'two announced',
      [head, news.replace('titled', 'after the "Karen Ogre" special, titled')],
    ],
    ['another kind of news', castPage.paragraphs],
  ])('stays whole in doubt: %s', (_, paragraphs) => {
    expect(given(paragraphs)).toEqual(paragraphs)
  })
})
