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

describe('what a model gets slightly wrong', () => {
  const page = {
    number: 1,
    outlet: 'animecorner',
    sourceName: 'Anime Corner',
    date: '2026-12-25',
    paragraphs: [
      'Foo Sets Fall 2027 Premiere',
      'Foo announced a fall 2027 premiere. Ken Abe voices the the hero and the staff is:',
      'Director: Emi Oka',
    ],
  }
  const read = (over: Parameters<typeof claim>[0]) =>
    verifyClaim(claim(over), [page])

  it('reads a month the page only calls a season as that season', () => {
    const said = read({
      kind: 'premiere',
      value: '2027-10',
      extras: {},
      paragraph: 2,
      quote: 'a fall 2027 premiere',
    })
    expect(said?.value).toBe('2027-fall')
  })

  it('finds a quote one list line below the paragraph it names', () => {
    const said = read({
      kind: 'staff',
      value: 'Emi Oka',
      extras: { role: 'Director' },
      paragraph: 2,
      quote: 'Director: Emi Oka',
    })
    expect(said?.paragraph).toBe(3)
  })

  it('takes a quote without a word the page doubles', () => {
    const said = read({
      kind: 'cast',
      value: 'Ken Abe',
      extras: {},
      paragraph: 2,
      quote: 'Ken Abe voices the hero',
    })
    expect(said?.value).toBe('Ken Abe')
  })
})

describe('what a quote may carry beside its claim', () => {
  const page = {
    number: 1,
    outlet: 'animecorner',
    sourceName: 'Anime Corner',
    date: '2026-12-25',
    paragraphs: [
      'Foo Reveals Trailer, Fall 2027 Premiere',
      'The previously announced Foo anime revealed a trailer and a fall 2027 premiere.',
      'The staff of Foo presented more cast members.',
    ],
  }
  const read = (over: Parameters<typeof claim>[0]) =>
    verifyClaim(claim({ extras: {}, paragraph: 2, ...over }), [page])

  it('takes an announced work for new news, not for a known one', () => {
    const said = read({
      kind: 'premiere',
      value: '2027-fall',
      quote:
        'The previously announced Foo anime revealed a trailer and a fall 2027 premiere',
    })
    expect(said?.novelty).toBe('new')
  })

  it('takes a trailer whose work the page names', () => {
    const quote = 'revealed a trailer'
    expect(read({ kind: 'trailer', value: 'Foo', quote })).not.toBeNull()
    expect(read({ kind: 'trailer', value: 'Bar', quote })).toBeNull()
  })

  it('takes no work for a person', () => {
    const said = read({
      kind: 'cast',
      value: 'Foo',
      extras: { about: 'Foo' },
      paragraph: 3,
      quote: 'staff of Foo presented more cast members',
    })
    expect(said).toBeNull()
  })
})

describe('a cast list the headline announces', () => {
  const role = { extras: {}, kind: 'cast' as const, value: 'Ken Abe' }
  const read = (paragraphs: string[]) =>
    verifyClaim(
      claim({
        ...role,
        paragraph: paragraphs.indexOf('Ken Abe plays Rolf.') + 1,
        quote: 'Ken Abe plays Rolf',
      }),
      [{ ...pages[0], paragraphs }],
      'The lead of the news.'
    )?.novelty
  const list = ['Emi Oka plays Vera.', 'Ken Abe plays Rolf.']

  it.each([
    ['opened by its line', ['Foo Announces Cast', 'The cast includes:']],
    [
      'after an embed',
      [
        'Foo Unveils More Cast',
        'The staff of Foo presented more cast members.',
        'The ending sequence is below:',
      ],
    ],
  ])('is new: %s', (_, head) => {
    expect(read([...head, ...list])).toBe('new')
  })

  it.each([
    ['an earlier list', ['Foo Unveils More Cast', 'The anime stars:']],
    ['no cast in the headline', ['Foo Gets a Date', 'The cast includes:']],
  ])('is only listed: %s', (_, head) => {
    expect(read([...head, ...list])).toBe('background')
  })
})
