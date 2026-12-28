import { describe, expect, it } from 'vitest'
import { creditClaims } from '@news/utils/source-claims/credits'
import { datedWork } from '@news/utils/source-claims/dated-work'
import { unsupportedProse } from '@news/utils/source-claims/eventful'

const read = (...lines: string[]) =>
  creditClaims([{ number: 1, paragraphs: ['Headline', ...lines] }]).map(
    ({ kind, value, extras }) => [kind, value, extras.role]
  )

describe('creditClaims', () => {
  it('reads job lines, part lines and the studio', () => {
    expect(
      read(
        'Series Composition and Screenplay: Nanami Higuchi',
        'Music: Tomggg',
        'Chief Animation Directors: Ken Abe, Emi Oka',
        'Rina Sato as Mikoto Misaka',
        'The previously announced anime by Kyoto Animation has a date.'
      )
    ).toEqual([
      ['staff', 'Nanami Higuchi', 'Series Composition and Screenplay'],
      ['staff', 'Tomggg', 'Music'],
      ['staff', 'Ken Abe', 'Chief Animation Directors'],
      ['staff', 'Emi Oka', 'Chief Animation Directors'],
      ['cast', 'Rina Sato', 'Mikoto Misaka'],
      ['studio', 'Kyoto Animation', undefined],
    ])
  })

  it.each([
    'Takuya Yamamura (Director) said: I am glad',
    'Note: Ken Abe was arrested on Sunday.',
    'He works as a director.',
  ])('reads nothing from %s', (line) => {
    expect(read(line)).toEqual([])
  })
})

describe('datedWork', () => {
  const pages = [
    'Foo by Ken Abe began in Jump GIGA in December 2020 and took a hiatus.',
    'VIZ Media licensed Foo for a Spring 2025 release.',
  ]
  const isOfWork = datedWork(
    { claims: [], work: 'Foo', subject: null } as never,
    pages
  )

  it.each([
    'VIZ Media holds the English license for a Spring 2025 release.',
    'Foo started in Jump GIGA in December 2020.',
  ])('passes %s', (text) => {
    expect(isOfWork(text.replace('English ', ''))).toBe(true)
  })

  it.each([
    'Ken Abe started Foo in December 2020.',
    'Foo started in Shonen Sunday in December 2020.',
    'Foo started in Jump GIGA in December 2019.',
    'The author began Foo in 2020.',
    'Foo started in Jump GIGA.',
  ])('does not pass %s', (text) => {
    expect(isOfWork(text)).toBe(false)
  })
})

describe('a job named with "and"', () => {
  const staff = (text: string) => ({
    kind: 'staff' as const,
    text,
    novelty: 'new' as const,
    outlets: [],
  })
  const claims = [
    staff('Director: Ken Abe'),
    staff('Series Composition and Screenplay: Emi Oka'),
  ]
  const story = {
    claims,
    events: ['staff' as const],
    work: 'Foo',
    subject: null,
    season: null,
    relation: null,
    eventName: null,
    licensor: null,
    announcedBy: null,
  }
  const isSaid = (text: string) => unsupportedProse([text], story).length === 0

  it('is one job of its person', () => {
    expect(
      isSaid(
        'The staff includes director Ken Abe and series composition and screenplay by Emi Oka.'
      )
    ).toBe(true)
  })

  it('still ties each job to its own person', () => {
    expect(
      isSaid(
        'The staff includes director Emi Oka and series composition and screenplay by Ken Abe.'
      )
    ).toBe(false)
  })
})
