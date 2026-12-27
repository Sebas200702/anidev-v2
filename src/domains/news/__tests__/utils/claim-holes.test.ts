/** Holes an independent security check found: each one has to hold. */
import { describe, expect, it } from 'vitest'
import { claim, pages } from '@news/__tests__/fixtures/source-claims'
import { holdsContact } from '@news/utils/news-doubts/contact'
import { unsupported } from '@news/utils/source-claims'
import { verifyClaim } from '@news/utils/source-claims/verify'
import type { Claim } from '@news/utils/story-input'

const on = (...paragraphs: string[]) => [{ ...pages[0], paragraphs }]
const season = (quote: string) =>
  claim({
    kind: 'new-season',
    value: 'Foo',
    extras: { about: 'Foo season 2' },
    paragraph: 1,
    quote,
  })

describe('the free fields of a claim', () => {
  const page = on('Foo premieres April 3, 2027.', 'Bar is a manga.')
  const dated = (about: string) =>
    claim({
      kind: 'premiere',
      value: '2027-04-03',
      extras: { about },
      paragraph: 1,
      quote: 'Foo premieres April 3, 2027',
    })

  it.each([
    'Attack on Titan final season cancelled',
    'Foo season 3',
    'Foo cancelled',
  ])('drops a claim about "%s", which the page lacks', (about) => {
    expect(verifyClaim(dated(about), page)).toBeNull()
  })

  it.each([
    ['Foo', 'Foo'],
    ['Foo anime', 'Foo anime'],
    ['Foo season 1', 'Foo'],
  ])('keeps "%s"', (about, kept) => {
    expect(verifyClaim(dated(about), page)?.extras.about).toBe(kept)
  })

  it('takes a role only from the sentence of the quote', () => {
    const both = on('Emi Oka joins Foo. Jiro Abe plays Otto.')
    const said = claim({
      paragraph: 1,
      quote: 'Emi Oka joins Foo',
      extras: { role: 'Otto', region: 'Mars', artist: 'Jiro Abe' },
    })
    expect(verifyClaim(said, both)?.extras).toEqual({})
  })
})

describe('a quote cut out of its sentence', () => {
  const quote = 'Foo season 2 has been confirmed'
  it.each([
    `It is false that ${quote}.`,
    `The studio denied that ${quote}.`,
    `There is a rumor that ${quote}.`,
    `If ${quote}, fans will be happy.`,
    `Has it happened, ${quote}?`,
    `It is not true, said Mr. Abe, that ${quote}.`,
    `${quote}. This is not true.`,
    `Nobody said that ${quote}.`,
    `No one says ${quote}.`,
    `Es falso que ${quote}.`,
    `FOO NEWS NOT TRUE: ${quote}`,
  ])('verifies nothing in "%s"', (paragraph) => {
    expect(verifyClaim(season(quote), on(paragraph))).toBeNull()
  })

  it('reads a plain sentence, with "no" inside a Japanese title', () => {
    const text = `${quote} (Sousou no Foo), the staff said on May 2.`
    expect(verifyClaim(season(quote), on(text))).not.toBeNull()
  })
})

describe('unsupported', () => {
  const told = (over: object) =>
    ({ novelty: 'new', outlets: ['A'], ...over }) as Claim
  const story = {
    events: ['cast' as const],
    work: 'Foo',
    subject: 'Fuu',
    season: '2',
    relation: null,
    eventName: null,
    licensor: null,
    announcedBy: null,
    claims: [
      told({ kind: 'cast', text: 'Vera: Emi Oka' }),
      told({
        kind: 'date',
        date: { role: 'premiere', value: '2027-04-03', subject: 'Foo' },
      }),
    ],
  }

  it.each([
    'Emi Oka was arrested for fraud.',
    'Emi Oka joins the cast of Bar as Vera.',
    'Emi Oka joins with Jiro Abe.',
    'Emi Oka joins 12 cast members.',
    'Foo season 3 premieres on April 3, 2027.',
    'Foo premieres on April 3, 2027 and was cancelled.',
    'Emi Oka performs the opening theme.',
    'Emi Oka does not join the cast.',
    'The cast grows.',
  ])('holds "%s"', (text) => {
    expect(unsupported([text], story)).toEqual([text])
  })

  it.each([
    'Emi Oka joins the cast of Foo as Vera',
    'Emi Oka stars as Vera in the second season of the anime Fuu.',
    'Foo season 2 premieres on April 3, 2027.',
  ])('lets "%s" through', (text) => {
    expect(unsupported([text], story)).toEqual([])
  })
})

describe('bare domains', () => {
  it.each(['See evil.ru now', 'Go to foo.example', 'BAD.SHOP', 'Evil.Life'])(
    'holds "%s"',
    (text) => expect(holdsContact([text])).toBe(true)
  )
  it.each(['Dr.Stone returns at 9 a.m. today', 'No.6 is back.', 'Vol. 2'])(
    'passes "%s"',
    (text) => expect(holdsContact([text])).toBe(false)
  )
})
