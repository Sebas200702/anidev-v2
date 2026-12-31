/** A quote cut with dots holds only as the page has it, whole. */
import { describe, expect, it } from 'vitest'
import { verifyClaim } from '@news/utils/source-claims/verify'
import type { QuotedClaim } from '@ai/agents'

const verified = (quote: string, paragraph: string) =>
  verifyClaim(
    {
      novelty: 'new',
      kind: 'premiere',
      value: '2027-01-15',
      extras: {},
      source: 1,
      paragraph: 2,
      quote,
    } as QuotedClaim,
    [
      {
        number: 1,
        outlet: 'a',
        sourceName: 'A',
        date: '2026-12-25',
        paragraphs: ['Foo Premieres', paragraph, 'on January 15, 2027'],
      },
    ]
  )

const PAGE =
  'The show Foo, as its staff said, will premiere on January 15, 2027.'

describe('a cut quote', () => {
  it.each(['...', '…'])('holds with every part in order: %s', (dots) => {
    const quote = `The show Foo ${dots} premiere on January 15, 2027`

    expect(verified(quote, PAGE)?.value).toBe('2027-01-15')
  })

  it.each([
    ['a short part', 'The show ... premiere on January 15, 2027'],
    ['parts out of order', 'on January 15, 2027 ... The show Foo'],
    ['a part not there', 'The show Foo ... airs on January 15, 2027'],
  ])('is refused with %s', (_, quote) => {
    expect(verified(quote, PAGE)).toBeNull()
  })

  it('is refused across two paragraphs', () => {
    const quote = 'The show Foo ... on January 15, 2027'

    expect(verified(quote, 'The show Foo will premiere.')).toBeNull()
  })

  it('cannot hide a denial between its parts', () => {
    const page =
      'The show Foo, staff said, will not premiere on January 15, 2027.'
    const quote = 'The show Foo ... premiere on January 15, 2027'

    expect(verified(quote, page)).toBeNull()
  })
})
