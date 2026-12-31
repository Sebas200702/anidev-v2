import { describe, expect, it } from 'vitest'
import { checkPageArticle } from '@news/mappers/news-draft'

const pages = [
  {
    number: 1,
    outlet: 'animecorner',
    sourceName: 'Anime Corner',
    date: '2026-12-25',
    paragraphs: ['Foo Casts Emi Oka', 'Emi Oka joins Foo on April 3, 2027.'],
  },
]
const catalog = [{ text: 'Studio of Foo: Madhouse.' }]
const check = (text: string, factIds: string[], headline = 'Emi Oka joins') =>
  checkPageArticle({ language: 'en' }, pages, catalog, {
    headline,
    standfirst: '',
    body: [{ subheading: null, text, factIds }],
  }).map(({ kind, paragraph }) => [paragraph, kind])

describe('checkPageArticle', () => {
  it('takes what the cited places hold', () => {
    const text = 'On April 3, 2027 she joins, and Madhouse animates it.'
    expect(check(text, ['S1P2', 'C1'])).toEqual([])
  })

  it('flags what only another place holds', () => {
    const text = 'On April 3, 2027 she joins, and Madhouse animates it.'
    expect(check(text, ['S1P2'])).toEqual([[0, 'name']])
  })

  it('flags a paragraph without a valid place', () => {
    expect(check('She joins.', [])).toEqual([[0, 'no-fact']])
    expect(check('She joins.', ['S9P9'])).toEqual([
      [0, 'fact-id'],
      [0, 'no-fact'],
    ])
  })

  it('flags a length or a rank no place gives', () => {
    const text = 'After a brief wait, Emi Oka gets a major role.'
    expect(check(text, ['S1P2'])).toEqual([
      [0, 'phrase'],
      [0, 'phrase'],
    ])
  })

  it('checks the headline against everything given', () => {
    const headline = 'Madhouse and Emi Oka on April 3, 2027'
    expect(check('She joins.', ['S1P2'], headline)).toEqual([])
    expect(check('She joins.', ['S1P2'], 'She joins on May 9')).toEqual([
      ['headline', 'date'],
    ])
  })
})
