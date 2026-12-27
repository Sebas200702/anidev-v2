import { describe, expect, it } from 'vitest'
import {
  claim,
  PARAGRAPHS,
  pages,
  premiere,
} from '@news/__tests__/fixtures/source-claims'
import { verifyClaim } from '@news/utils/source-claims/verify'

describe('verifyClaim', () => {
  it('keeps a claim that its quote holds, whatever the case', () => {
    const said = claim({ quote: 'emi OKA joins Foo season 2, as Vera' })
    expect(verifyClaim(said, pages)).toEqual(said)
  })

  it.each([
    ['a quote that is not there', { quote: 'Emi Oka leaves Foo as Vera' }],
    ['the wrong paragraph', { paragraph: 3 }],
    ['no such source', { source: 2 }],
    ['a name its quote lacks', { value: 'Mia Sato' }],
    ['half a name', { value: 'Emi Ok' }],
    ['a kind the paragraph does not tell', { kind: 'ending_song' as const }],
    [
      'a stage told as a service',
      {
        kind: 'streaming' as const,
        value: 'YouTube',
        paragraph: 6,
        quote: 'will stream on YouTube',
      },
    ],
  ])('drops %s', (_, over) => {
    expect(verifyClaim(claim(over), pages)).toBeNull()
  })

  it('leaves out a role or singer the paragraph lacks', () => {
    const said = claim({ extras: { role: 'Rolf' } })
    expect(verifyClaim(said, pages)?.extras).toEqual({})
  })

  it.each([
    ['2027-04-03', '2027-04-03'],
    ['2027-04-04', undefined],
    ['April', undefined],
  ])('reads the date %s as %s', (value, expected) => {
    expect(verifyClaim(premiere(value), pages)?.value).toBe(expected)
  })

  it('leaves out a year its quote does not give', () => {
    const said = claim({
      kind: 'announced_on',
      value: '2026-12-25',
      quote: 'announced on December 25',
    })
    expect(verifyClaim(said, pages)?.value).toBe('--12-25')
  })

  it('takes a returning name, or one only listed, for background', () => {
    const old = claim({
      value: 'Ken Abe',
      extras: { role: 'Rolf' },
      paragraph: 4,
      quote: 'Ken Abe is returning as Rolf',
    })
    const listed = claim({
      kind: 'staff',
      value: 'Mia Sato',
      extras: {},
      paragraph: 4,
      quote: 'Mia Sato directs',
    })
    expect(verifyClaim(old, pages)?.novelty).toBe('background')
    expect(verifyClaim(listed, pages, PARAGRAPHS[1])?.novelty).toBe(
      'background'
    )
  })
})

describe('a list below the news', () => {
  const list = [
    {
      ...pages[0],
      paragraphs: [
        'Emi Oka joins the cast as Vera.',
        'Ken Abe as Rolf, a cleric',
        'The anime stars:',
        'Mia Sato as Ada, a knight',
      ],
    },
  ]
  it.each([
    ['Ken Abe', 2, 'new'],
    ['Mia Sato', 4, 'background'],
  ])('takes %s as told by its opening line', (value, paragraph, novelty) => {
    const quote = list[0].paragraphs[paragraph - 1]
    const said = claim({ value, paragraph, quote, extras: {} })
    expect(
      verifyClaim(said, list, 'Emi Oka joins the cast as Vera.')?.novelty
    ).toBe(novelty)
  })
})
